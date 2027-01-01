import unittest
from audit import ORCID, catalog, check_output, doi, reconcile, zenodo

KEY = '10.5281/zenodo.123'
WORK = dict(title='Test', date='2026-01-01', kind='Software', version='1', doi=KEY, parent=KEY)


def group(key=KEY):
    return {'work-summary': [{'put-code': 1, 'type': 'software',
            'title': {'title': {'value': 'Test'}, 'subtitle': {'value': 'A study'}},
            'publication-date': {'year': {'value': '2026'}},
            'external-ids': {'external-id': [{'external-id-type': 'doi',
                'external-id-value': key, 'external-id-relationship': 'self'}]}}]}


def record(key=KEY):
    return {'id': key, 'doi': key, 'metadata': {'title': 'Test', 'publication_date': WORK['date'],
            'version': '1', 'resource_type': {'type': 'software'}, 'creators': [{'orcid': ORCID}]}}


class Audit(unittest.TestCase):
    def test_subtitle_and_grouped_sources(self):
        g = group()
        g['work-summary'] *= 2
        self.assertEqual(reconcile({KEY: WORK}, [g], [record()]), [])
        self.assertEqual(reconcile({KEY: WORK}, [group('https://doi.org/'+KEY.upper())], [record()]), [])

    def test_duplicate(self):
        errors = []
        catalog([WORK, WORK], errors)
        self.assertEqual(len(errors), 2)
        self.assertEqual(doi('10.6084/m9.figshare.123.v2'), '10.6084/m9.figshare.123')
        self.assertTrue(reconcile({KEY: WORK}, [group(), group()], [record()]))

    def test_new_records_in_either_registry(self):
        self.assertTrue(reconcile({KEY: WORK}, [group(), group('10.2139/ssrn.999')], [record()]))
        self.assertTrue(reconcile({KEY: WORK}, [group()], [record(), record(KEY+'4')]))

    def test_missing_and_changed(self):
        self.assertTrue(reconcile({KEY: WORK}, [group('10.2139/ssrn.999')], [record()]))
        for field in ('title', 'version', 'kind', 'date'):
            changed = dict(WORK, **{field: 'Dataset' if field == 'kind' else '2025-01-01'})
            self.assertTrue(reconcile({KEY: changed}, [group()], [record()]))
        r = record()
        r['metadata']['creators'] = []
        self.assertTrue(reconcile({KEY: WORK}, [group()], [r]))

    def test_weekly_datasets_require_one_series_and_distinct_versions(self):
        first = dict(WORK, kind='Dataset', seriesDoi=KEY+'0')
        second = dict(first, doi=KEY+'1', version='2')
        errors = []
        catalog([first, second], errors)
        self.assertEqual(errors, [])
        for change in (dict(seriesDoi=KEY+'2'), dict(version='1'), dict(kind='Software'), dict(doi=KEY)):
            errors = []
            catalog([first, dict(second, **change)], errors)
            self.assertTrue(errors)
        errors = reconcile({KEY: first}, [group()], [dict(record(), conceptdoi=KEY+'2')])
        self.assertIn('Zenodo series mismatch: ' + KEY, errors)

    def test_grouped_dataset_versions_still_require_each_doi(self):
        first, second, series = KEY, KEY + '1', KEY + '0'
        works, deposits, summaries = {}, [], []
        for n, key in enumerate((first, second), 1):
            works[key] = dict(WORK, doi=key, parent=key, kind='Dataset', version=str(n), seriesDoi=series)
            item = dict(record(key), conceptdoi=series)
            item['metadata'].update(resource_type={'type': 'dataset'}, version=str(n))
            deposits.append(item)
            summaries.append(dict(group(key)['work-summary'][0], type='data-set'))
        concept = dict(group(series)['work-summary'][0], type='data-set')

        def check(rows):
            return reconcile(works, [{'work-summary': rows}], deposits)

        self.assertEqual(check(summaries), [])
        self.assertEqual(check([concept, *summaries]), [])
        self.assertIn('Missing from public ORCID: ' + second, check([concept, summaries[0]]))
        self.assertTrue(check([dict(concept, type='software'), *summaries]))
        deposits[1]['conceptdoi'] = KEY + '9'
        self.assertIn('Zenodo series mismatch: ' + second, check(summaries))

    def test_missing_output(self):
        self.assertTrue(check_output({KEY: WORK}, '', ''))

    def test_pagination_and_partial_response(self):
        def fetch(url):
            self.assertIn('allversions=true', url)
            return {'hits': {'total': 2, 'hits': next(pages)}}

        pages = iter([[record()], [record(KEY+'4')]])
        self.assertEqual(len(zenodo(fetch)), 2)
        with self.assertRaises(ValueError):
            zenodo(lambda _: {'hits': {'total': 2, 'hits': []}})

    def test_group_contains_two_primary_records(self):
        key = KEY+'4'
        g = group()
        g['work-summary'] += group(key)['work-summary']
        records = {KEY: WORK, key: dict(WORK, doi=key, parent=key)}
        self.assertTrue(reconcile(records, [g], [record(), record(key)]))

    def test_duplicate_button_and_bad_citation(self):
        html = f'<button data-doi="{KEY}" data-citation="wrong"></button>'
        errors = check_output({KEY: WORK}, html*2, '')
        self.assertTrue(any('repeated' in e for e in errors))
        self.assertTrue(any('Citation or link' in e for e in errors))
