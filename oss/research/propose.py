"""Prepare additions only. No write credentials or network mutations here."""
from collections import defaultdict
from datetime import date
from difflib import SequenceMatcher
from html import unescape
import json
from pathlib import Path
import re

from audit import ORCID, SUBTYPES, ZEN, catalog, doi, read, agrees, words, zenodo

FILE = Path('oss/research/works.json')


def fetch(url):
    return json.loads(read(url))


def dataset_fields(kind, metadata):
    if kind != 'Dataset':
        return {}
    raw = metadata.get('description')
    text = unescape(re.sub(r'<[^>]*>', ' ', raw)) if isinstance(raw, str) else ''
    return {'description': ' '.join(text.split())}


def external(key, load):
    if re.fullmatch(r'10\.6084/m9\.figshare\.\d+', key):
        m = load('https://api.figshare.com/v2/articles/' + key.split('.')[-1])
        kind = {'dataset': 'Dataset', 'online resource': 'Resource', 'preprint': 'Paper',
                'software': 'Software'}.get(m['defined_type_name'])
        if (doi(m['doi']) == key and kind and
                [a.get('orcid_id') for a in m['authors']] == [ORCID]):
            return dict(title=m['title'], kind=kind, doi=key, publisher='Figshare',
                        version=str(m['version']), date=m['published_date'][:10],
                        **dataset_fields(kind, m))
    if re.fullmatch(r'10\.2139/ssrn\.\d+', key):
        m = load('https://api.crossref.org/works/' + key)['message']
        if (doi(m['DOI']) == key and m['type'] == 'posted-content' and m.get('subtype') == 'preprint' and
                [a.get('ORCID') for a in m['author']] == ['https://orcid.org/'+ORCID]):
            parts = m['published']['date-parts'][0]
            published = date(*parts).isoformat() if len(parts) == 3 else str(parts[0])
            return dict(title=m['title'][0], kind='Paper', doi=key, publisher='SSRN', date=published)


def deposit(record):
    m = record['metadata']
    key = doi(record['doi'])
    kind = ZEN.get(m['resource_type']['type'])
    versions = m.get('relations', {}).get('version', [])
    if (not kind or key != '10.5281/zenodo.' + str(record['id'])
            or not str(record['id']).isdigit() or not record.get('submitted')
            or record.get('state') != 'done' or len(versions) != 1
            or versions[0].get('index') != 0 or not versions[0].get('is_last')
            or [c.get('orcid') for c in m['creators']] != [ORCID]):
        return None
    item = dict(title=m['title'], kind=kind, doi=key, version=m.get('version',''),
                date=m['publication_date'], **dataset_fields(kind, m))
    if kind == 'Paper':
        subtype = SUBTYPES.get(m['resource_type'].get('subtype'))
        if not subtype:
            return None
        item['citationType'] = subtype
    return item


def safe(item):
    if not item or not words(item['title']) or len(item['title']) > 500:
        return False
    if item['kind'] == 'Dataset':
        summary = item.get('description', '')
        if not 50 <= len(summary) <= 5000 or re.search(r'[\x00-\x1f<>]', summary):
            return False
    # Avoid markup, BibTeX control characters and multiline fields.
    if re.search(r'[\x00-\x1f<>\\{}]', item['title'] + item.get('version','')):
        return False
    if not re.fullmatch(r'[\w.+-]{0,90}',item.get('version','')):
        return False
    if re.fullmatch(r'\d{4}', item['date']):
        return item.get('publisher') == 'SSRN'
    return date.fromisoformat(item['date']).isoformat() == item['date']


def similar(a, b):
    a, b = words(a), words(b)
    return a == b or SequenceMatcher(None, a, b, autojunk=False).ratio() >= .92


def propose(works, groups, deposits, load=fetch):
    errors = []
    known = catalog(works, errors)
    if errors or not groups or not deposits:
        raise ValueError('Invalid or incomplete audit input')
    sources = defaultdict(list)
    for g in groups:
        keys = {doi(e['external-id-value']) for s in g['work-summary']
                for e in s['external-ids']['external-id']
                if e['external-id-type'] == 'doi' and e['external-id-relationship'] == 'self'}
        for key in keys:
            sources[key].append((keys, g))
    archive = {doi(r['doi']): r for r in deposits}
    if len(archive) != len(deposits):
        raise ValueError('Duplicate archive DOI')
    candidates = {}
    for key in sorted((sources.keys() | archive.keys()) - known.keys()):
        matches = sources.get(key, [])
        if len(matches) > 1 or (matches and len(matches[0][0]) > 1):
            continue  # Another edition or a grouped work needs editorial review.
        item = deposit(archive[key]) if key in archive else external(key, load)
        if not safe(item):
            continue
        if matches:
            group = matches[0][1]
            # Reuse the audit's title, year and type comparison.
            if not any(agrees(item, s) for s in group['work-summary']):
                continue
        candidates[key] = item
    titles = [w['title'] for w in known.values()]
    additions = [w for k,w in candidates.items()
                 if not any(similar(w['title'], t) for t in titles)
                 and not any(similar(w['title'], v['title']) for j,v in candidates.items() if k != j)]
    return sorted(works + additions, key=lambda w:w['date'], reverse=True) if additions else works


if __name__ == '__main__':
    current = json.loads(FILE.read_text(encoding='utf8'))
    result = propose(current, fetch('https://pub.orcid.org/v3.0/'+ORCID+'/works')['group'], zenodo(fetch))
    if result != current:
        FILE.write_text(json.dumps(result, ensure_ascii=False, indent=2)+'\n',encoding='utf8')
    print(f'{len(result)-len(current)} unambiguous additions. Other findings require manual review.')
