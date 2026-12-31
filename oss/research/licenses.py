"""Compare the licence shown for each dataset with its versioned source."""
from collections import Counter
from html import unescape
import json
import re

GIRD = '10.5281/zenodo.25162320'
FIG = '10.6084/m9.figshare.35196664'
INVENTORY = '10.6084/m9.figshare.35527894'
STANDARD = {
    'cc-by-4.0': ('CC BY 4.0', 'https://creativecommons.org/licenses/by/4.0/'),
    'cc-by-sa-4.0': ('CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/'),
}
TERMS = [STANDARD['cc-by-4.0'], ('CC0', 'https://creativecommons.org/publicdomain/zero/1.0/'),
         ('mandatory dataset terms', 'https://www.worldbank.org/ext/en/legal/terms-conditions/datasets')]


def licence(w):
    return w.get('licenseLabel'), w.get('license')


def page(datasets, html):
    errors = []
    parts = [item for block in re.findall(r'<script[^>]*type="application/ld\+json"[^>]*>(.*?)</script>', html, re.S)
             for item in json.loads(block).get('hasPart', []) if item.get('@type') == 'Dataset']
    rows = re.findall(r'<li data-kind="Dataset"[^>]*>(.*?)</li>', html, re.S)
    keys = Counter(w['doi'] for w in datasets)
    if (not {GIRD, FIG} <= keys.keys() or len(keys) < 6 or len(rows) != len(keys)
            or Counter(item.get('identifier') for item in parts) != keys):
        errors.append('Dataset coverage differs between catalogue, HTML and JSON-LD')
    for w in datasets:
        key = w['doi']
        if [item.get('license') for item in parts if item.get('identifier') == key] != [w.get('license')]:
            errors.append('JSON-LD licence mismatch: '+key)
        details = [d for row in rows if f'data-doi="{key}"' in row
                   for d in re.findall(r'<details>(.*?)</details>', row, re.S)]
        if len(details) != 1:
            errors.append('Missing or duplicate dataset disclosure: '+key)
            continue
        section = details[0]
        links = [(unescape(label), unescape(url)) for url, label in
                 re.findall(r'<a href="([^"]+)">([^<]+)</a>', section)]
        paras = [unescape(re.sub('<[^>]+>', '', para)) for para in re.findall('<p>(.*?)</p>', section, re.S)]
        if key == GIRD:
            terms = w['componentTerms']
            if (w['license'] != 'https://research.korayoner.dev/#gird-r8-rights'
                    or html.count('id="gird-r8-rights"') != 1 or 'id="gird-r8-rights"' not in section
                    or [(t['label'], t['url']) for t in terms] != TERMS
                    or links != TERMS + [('Zenodo record', 'https://doi.org/'+key)]
                    or paras[1:] != [w['licenseLabel']+'. '+w['rightsScope'],
                                     *(t['text'] for t in terms), w['rightsNote']+' Zenodo record']):
                errors.append('Component terms or licence links differ: '+key)
        elif (licence(w) not in STANDARD.values() or links != [licence(w)]
              or paras[1:] != ['Data licence: '+w.get('licenseLabel', '')]):
            errors.append('Visible dataset licence mismatch: '+key)
    return errors


def figshare(w, read):
    version = str(w['version'])
    if not version.isdigit():
        return False
    article = json.loads(read('https://api.figshare.com/v2/articles/35196664/versions/'+version))
    files = [f for f in article['files'] if f['name'] == 'README-Earth-Afterlight.txt']
    if (article['doi'] != FIG+'.v'+version or str(article['version']) != version
            or len(files) != 1 or files[0]['is_link_only'] or not 0 < files[0]['size'] < 65536):
        return False
    url = files[0]['download_url']
    if url != 'https://ndownloader.figshare.com/files/'+str(int(files[0]['id'])):
        return False
    meta = article.get('license') or {}
    label, link = licence(w)
    lines = [line.strip() for line in read(url, '*/*').splitlines()
             if line.strip().startswith('Country statistics licence:')]
    return (lines == ['Country statistics licence: '+label]
            and meta.get('name') in (None, label) and meta.get('url') in (None, link))


def component_record(w, metadata):
    terms = w['componentTerms']
    statement = ' '.join([t['text'] for t in terms] + ['See '+terms[-1]['url']+'.', w['rightsScope']])
    rights = metadata.get('rights', [])
    return (metadata.get('version') == w['version'] and metadata.get('copyright') == w['rightsNote']
            and len(rights) == 1 and not rights[0].get('id')
            and rights[0]['title']['en'] == w['licenseLabel']
            and rights[0]['description']['en'] == statement)


def deposited(w, rights):
    if w['doi'] == GIRD:
        return (len(rights) == 2 and {r.get('rights') for r in rights} == {w['licenseLabel'], w['rightsNote']}
                and not any(r.get('rightsIdentifier') for r in rights))
    return (len(rights) == 1 and STANDARD.get(rights[0].get('rightsIdentifier')) == licence(w)
            and rights[0].get('rightsUri') == w['license']+'legalcode')


def sources(datasets, deposits, read, temporary, stats):
    errors = []
    records = {r['doi']: r for r in deposits}
    for w in datasets:
        key = w['doi']
        if key == FIG:
            valid = figshare(w, read)
        elif key == INVENTORY:
            # The Figshare article omits the licence. DataCite records it per version.
            version_doi = key + '.v' + w['version']
            info = json.loads(read('https://api.datacite.org/dois/' + version_doi))['data']['attributes']
            valid = (info['doi'] == version_doi and info['state'] == 'findable'
                     and deposited(w, info['rightsList']))
        elif key not in records:
            valid = False
        else:
            record = records[key]
            meta = record['metadata']
            if 'rightsList' in record:
                valid = deposited(w, record['rightsList'])
            elif key == GIRD:
                valid = not meta.get('license')
            else:
                valid = STANDARD.get((meta.get('license') or {}).get('id')) == licence(w)
            if key == GIRD:
                try:
                    export = json.loads(read('https://zenodo.org/records/25162320/export/json'))
                except OSError as exc:
                    if not temporary(exc):
                        raise
                    rights = record.get('rightsList')
                    if rights is None:
                        rights = json.loads(read('https://api.datacite.org/dois/'+GIRD))['data']['attributes']['rightsList']
                    valid = valid and deposited(w, rights)
                    message = 'GIRD export unavailable. DataCite only. Full component comparison pending.'
                    print('::warning::'+message)
                    stats.append(message)
                else:
                    valid = valid and component_record(w, export['metadata'])
        if not valid:
            errors.append('Source licence mismatch: '+key)
    stats.append(f'Dataset licences checked: {len(datasets)} (including Figshare version README).')
    return errors
