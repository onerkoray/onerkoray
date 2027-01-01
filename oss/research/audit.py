"""Read-only reconciliation of published records. Run from the repository root."""
import argparse
from collections import defaultdict, Counter
from html.parser import HTMLParser
import json
import os
from pathlib import Path
import re
import ssl
import time
import urllib.error
import urllib.parse
import urllib.request

import licenses

ORCID = '0009-0005-8730-3577'
SITE = 'https://research.korayoner.dev/'
TYPES = {'Paper': {'preprint', 'working-paper', 'journal-article'},
         'Resource': {'online-resource'}, 'Dataset': {'data-set'}, 'Software': {'software'}}
ZEN = {'publication': 'Paper', 'dataset': 'Dataset', 'software': 'Software'}
SUBTYPES = {'workingpaper': 'Working paper', 'preprint': 'Preprint'}


def doi(value):
    value = re.sub(r'^(?:https?://(?:dx\.)?doi\.org/|doi:\s*)', '', value.strip().lower())
    return re.sub(r'^(10\.6084/m9\.figshare\.\d+)\.v\d+$', r'\1', value)


def words(value):
    return re.sub(r'[\W_]+', ' ', value.casefold()).strip()


def read(url, accept='application/json'):
    req = urllib.request.Request(url, headers={'Accept': accept, 'User-Agent': 'ResearchAudit/1.0 (+' + SITE + ')'})
    timeout = 12 if req.host == "zenodo.org" else 25
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req, timeout=timeout) as response:
                return response.read().decode('utf-8')
        except (OSError, urllib.error.URLError) as exc:
            if isinstance(exc, urllib.error.HTTPError):
                exc.close()
            if attempt == 2 or (isinstance(exc, urllib.error.HTTPError) and exc.code < 500 and exc.code not in (408, 429)):
                raise
            time.sleep(3 * 2**attempt)


def zenodo(fetch):
    # Weekly snapshots have separate citations, including earlier versions.
    results = []
    query = {'q': f'metadata.creators.person_or_org.identifiers.identifier:"{ORCID}"',
             'size': 25, 'allversions': 'true'}
    for page in range(1, 101):
        query['page'] = page
        data = fetch('https://zenodo.org/api/records?' + urllib.parse.urlencode(query))['hits']
        total = data['total']
        if isinstance(total, dict):
            if total.get('relation', 'eq') != 'eq':
                raise ValueError('Zenodo returned an inexact total')
            total = total['value']
        results.extend(data['hits'])
        if len(results) == total and total and len({r['id'] for r in results}) == total:
            return results
        if not data['hits'] or len(results) >= total:
            break
    raise ValueError('Incomplete or empty Zenodo search. Check pagination before editing records.')


def datacite(fetch):
    """Read Zenodo's public DOI deposits, independently of the local catalogue."""
    query = {'query': f'creators.nameIdentifiers.nameIdentifier:"{ORCID}"',
             'client-id': 'cern.zenodo', 'page[size]': 100}
    records = {}
    total = None
    for page in range(1, 101):
        query['page[number]'] = page
        result = fetch('https://api.datacite.org/dois?' + urllib.parse.urlencode(query))
        if total is None:
            total = result['meta']['total']
        if not total or total != result['meta']['total'] or not result['data']:
            raise ValueError('Empty or changing DataCite result')
        for row in result['data']:
            m = row['attributes']
            key = row['id']
            if (row['relationships']['client']['data']['id'] != 'cern.zenodo'
                    or m['state'] != 'findable' or m['doi'] != key
                    or not re.fullmatch(r'10\.5281/zenodo\.\d+', key) or key in records):
                raise ValueError('Invalid or duplicate DataCite DOI: ' + key)
            records[key] = m
        if len(records) >= total:
            break
    if len(records) != total:
        raise ValueError('Incomplete DataCite search')

    # Do not guess which version is current from dates or DOI ordering.
    concepts, versions = set(), set()
    for key, m in records.items():
        links = [(x['relationType'], x['relatedIdentifier']) for x in m['relatedIdentifiers']
                 if x['relationType'] in ('HasVersion', 'IsVersionOf')
                 and x['relatedIdentifierType'] == 'DOI']
        if not links or len(links) != len(set(links)):
            raise ValueError('Ambiguous version history, verify on Zenodo: ' + key)
        if all(rel == 'HasVersion' for rel, _ in links):
            concepts.update((key, target) for _, target in links)
        elif len(links) == 1:
            versions.add((links[0][1], key))
        else:
            raise ValueError('Ambiguous parent for Zenodo version: ' + key)
    if concepts != versions:
        raise ValueError('Incomplete Zenodo concept/version pairs in DataCite')

    deposits = []
    for concept, key in sorted(versions):
        m = records[key]
        issued, = [d['date'] for d in m['dates'] if d['dateType'] == 'Issued']
        creators = []
        for author in m['creators']:
            ids = [i['nameIdentifier'].removeprefix('https://orcid.org/')
                   for i in author['nameIdentifiers'] if i['nameIdentifierScheme'] == 'ORCID']
            creators.append({'orcid': ids[0] if len(ids) == 1 else None})
        types = m['types']
        kind = types['resourceTypeGeneral']
        resource = {'type': kind.lower()}
        if kind == 'Preprint':
            resource = {'type': 'publication', 'subtype': 'preprint'}
        elif kind == 'Text' and types['resourceType'] == 'Working paper':
            resource = {'type': 'publication', 'subtype': 'workingpaper'}
        deposits.append({'doi': key, 'conceptdoi': concept, 'rightsList': m.get('rightsList', []), 'metadata': {
            'title': m['titles'][0]['title'], 'publication_date': issued,
            'version': m['version'] or '', 'resource_type': resource, 'creators': creators}})
    return deposits


def temporary(exc):
    return (isinstance(exc, (TimeoutError, ConnectionError, urllib.error.URLError))
            and not isinstance(getattr(exc, 'reason', None), ssl.SSLError)
            and (not isinstance(exc, urllib.error.HTTPError) or exc.code in (408, 429, 500, 502, 503, 504)))


def registry(fetch):
    try:
        return zenodo(fetch), 'Zenodo'
    except (TimeoutError, ConnectionError, urllib.error.URLError) as exc:
        if not temporary(exc):
            raise
        print('Zenodo unavailable. Checking its live DataCite deposits. Drafts disabled.', flush=True)
        return datacite(fetch), 'Zenodo via DataCite'


def catalog(works, errors):
    records, titles = {}, {}
    snapshots = set()
    for w in works:
        title = words(w['title'])
        series = w.get('seriesDoi')
        if series:
            pair = (series, w.get('version'))
            if (w['kind'] != 'Dataset' or not re.fullmatch(r'10\.5281/zenodo\.\d+', series)
                    or not pair[1] or pair in snapshots or series == w['doi']):
                errors.append('Invalid or repeated dataset version: ' + w['doi'])
            snapshots.add(pair)
        if title in titles and (not series or series != titles[title].get('seriesDoi')):
            errors.append(f"Repeated primary title: {titles[title]['doi']} and {w['doi']}")
        titles[title] = w
        for item in [w, *w.get('editions', [])]:
            key = doi(item['doi'])
            if key in records:
                errors.append('Duplicate DOI: ' + key)
            records[key] = dict(item, kind=w['kind'], parent=doi(w['doi']))
    return records


def agrees(item, s):
    title = s['title']
    full = title['title']['value'] + ' ' + (title.get('subtitle') or {}).get('value', '')
    year = ((s.get('publication-date') or {}).get('year') or {}).get('value')
    return (words(item['title']) in {words(full), words(title['title']['value'])} and year == item['date'][:4]
            and s['type'] in TYPES[item['kind']])


def reconcile(records, groups, deposits):
    errors, owners, summaries = [], {}, defaultdict(list)
    if not groups or not deposits:
        raise ValueError('Empty registry response')
    # ORCID can group multiple version DOIs with the series DOI. Only trust
    # relationships confirmed by the registry and keep checking every version.
    series = {}
    for deposit in deposits:
        key = doi(deposit['doi'])
        item = records.get(key, {})
        concept = item.get('seriesDoi')
        if item.get('kind') == 'Dataset' and concept and concept == deposit.get('conceptdoi'):
            series[key] = concept
    concepts = set(series.values())
    for i, group in enumerate(groups):
        related = set()
        for s in group['work-summary']:
            keys = {doi(e['external-id-value']) for e in s['external-ids']['external-id']
                    if e['external-id-type'] == 'doi' and e['external-id-relationship'] == 'self'}
            for key in keys:
                summaries[key].append(s)
                if key in concepts:
                    related.add(key)
                elif key in records:
                    related.add(series.get(key, records[key]['parent']))
                if owners.setdefault(key, i) != i:
                    errors.append('DOI in multiple ORCID groups: ' + key)
        if i not in owners.values():
            errors.append('Review ORCID work without self DOI: ' + str(group['work-summary'][0]['put-code']))
        if len(related) > 1:
            errors.append('One ORCID group split across Research rows: ' + ', '.join(sorted(related)))

    for key in sorted(summaries.keys() - records.keys() - concepts):
        errors.append('Missing from Research (ORCID): ' + key)
    for concept in concepts & summaries.keys():
        titles = {words(records[k]['title']) for k, parent in series.items() if parent == concept}
        if not all(s['type'] in TYPES['Dataset'] and words(s['title']['title']['value']) in titles
                   for s in summaries[concept]):
            errors.append('Check ORCID series title or type: ' + concept)
    for key in sorted(records.keys() - summaries.keys()):
        errors.append('Missing from public ORCID: ' + key)
    for key in records.keys() & summaries.keys():
        item = records[key]
        if not any(agrees(item, s) for s in summaries[key]):
            errors.append('Check ORCID title, year or type: ' + key)

    seen = set()
    for r in deposits:
        key, m = doi(r['doi']), r['metadata']
        if key in seen:
            errors.append('Duplicate Zenodo result: ' + key)
        seen.add(key)
        if key not in records:
            errors.append('New Zenodo record or version: ' + key)
        else:
            if records[key].get('seriesDoi') and records[key]['seriesDoi'] != r.get('conceptdoi'):
                errors.append('Zenodo series mismatch: ' + key)
            expected = dict(title=m['title'], date=m['publication_date'], version=m.get('version',''),
                            kind=ZEN.get(m['resource_type']['type'], 'unknown'))
            if expected['kind'] == 'Paper':
                expected['citationType'] = SUBTYPES.get(m['resource_type'].get('subtype'), 'unknown')
            for field, value in expected.items():
                if records[key].get(field, '') != value:
                    errors.append(f'Zenodo {field} mismatch: {key}')
        if key not in summaries:
            errors.append('Zenodo record absent from ORCID: ' + key)
        if [c.get('orcid') for c in m['creators']] != [ORCID]:
            errors.append('Review Zenodo authors before citing: ' + key)
    for key in records:
        if key.startswith('10.5281/zenodo.') and key not in seen:
            errors.append('Check superseded or missing Zenodo DOI: ' + key)
    return errors



class Citations(HTMLParser):
    def __init__(self):
        super().__init__()
        self.buttons = []
        self.links = set()

    def handle_starttag(self, tag, attrs):
        attr = dict(attrs)
        if tag == 'button' and 'data-doi' in attr:
            self.buttons.append((attr['data-doi'], attr.get('data-citation')))
        if tag == 'a':
            self.links.add(attr.get('href'))


def check_output(records, html, bib):
    errors = []
    page = Citations()
    page.feed(html)
    if Counter(k for k, _ in page.buttons) != Counter(records.keys()):
        errors.append('Missing, extra or repeated citation buttons')
    for key, text in page.buttons:
        if key not in records:
            continue
        w = records[key]
        kind = w.get('citationType') or {'Resource':'Online resource','Paper':'Preprint'}.get(w['kind'],w['kind'])
        version = ' (version ' + w['version'] + ')' if w.get('version') else ''
        url = 'https://doi.org/' + key
        expected = f"Öner, K. ({w['date'][:4]}). {w['title']}{version} [{kind}]. {w.get('publisher','Zenodo')}. {url}"
        if text != expected or url not in page.links:
            errors.append('Citation or link mismatch: ' + key)
    entries = bib.split('@misc{')[1:]
    primary = [k for k, w in records.items() if k == w['parent']]
    if len(entries) != len(primary):
        errors.append('Unexpected BibTeX entry count')
    for key in primary:
        w = records[key]
        fields = ['author = {Öner, Koray}', 'doi = {'+key+'}', 'year = {'+w['date'][:4]+'}',
                  'publisher = {'+w.get('publisher','Zenodo')+'}', 'url = {https://doi.org/'+key+'}',
                  'title = {{'+w['title'].replace('&',r'\&').replace('%',r'\%')+'}}']
        if w.get('version'):
            fields.append('version = {'+w['version']+'}')
        fields.extend('DOI '+k for k,r in records.items() if k != key and r['parent'] == key)
        if sum(all(field in entry for field in fields) for entry in entries) != 1:
            errors.append('BibTeX mismatch: ' + key)
    return errors


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--live', action='store_true')
    parser.add_argument('--offline', action='store_true')
    args = parser.parse_args()
    errors = []
    works = json.loads(Path('oss/research/works.json').read_text(encoding='utf8'))
    records = catalog(works, errors)
    bib = Path('dist/koray-oner.bib').read_text(encoding='utf8')
    datasets = [w for w in works if w['kind'] == 'Dataset']
    built = Path('dist/research.html').read_text(encoding='utf8')
    errors.extend(check_output(records, built, bib))
    errors.extend(licenses.page(datasets, built))
    stats = [f'Research: {len(works)} works, {len(records)} DOIs']
    if not args.offline:
        groups = json.loads(read('https://pub.orcid.org/v3.0/'+ORCID+'/works'))['group']
        deposits, source = registry(lambda url: json.loads(read(url)))
        errors.extend(reconcile(records, groups, deposits))
        errors.extend(licenses.sources(datasets, deposits, read, temporary, stats))
        stats.append(f'ORCID: {len(groups)} groups. {source}: {len(deposits)} published records.')
    if args.live:
        live_bib = read(SITE+'koray-oner.bib', '*/*')
        live = read(SITE, 'text/html')
        errors.extend('Live: '+e for e in check_output(records, live, live_bib))
        errors.extend('Live: '+e for e in licenses.page(datasets, live))
        if live_bib != bib:
            errors.append('Live BibTeX differs from build')
        stats.append('Live HTML and BibTeX checked.')
    missing = any(e.startswith(('New Zenodo record or version:', 'Missing from Research (ORCID):'))
                  for e in errors)
    if args.live and not args.offline and source == 'Zenodo' and os.getenv('GITHUB_OUTPUT') and (
            missing or os.getenv('GITHUB_EVENT_NAME') == 'workflow_dispatch'):
        with open(os.environ['GITHUB_OUTPUT'], 'a', encoding='utf8') as stream:
            print('prepare=true', file=stream)
    report = '\n'.join(stats + [f'{len(errors)} findings'] + sorted(errors))
    print(report.replace('::', ': :'))
    if os.getenv('GITHUB_STEP_SUMMARY'):
        import html
        with open(os.environ['GITHUB_STEP_SUMMARY'], 'a', encoding='utf8') as stream:
            stream.write('<pre>'+html.escape(report)+'</pre>\n')
    return int(bool(errors))


if __name__ == '__main__':
    raise SystemExit(main())
