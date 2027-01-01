import io
import unittest
import urllib.error
from unittest.mock import Mock

from audit import ORCID, datacite, registry


def record(number, relation, other):
    key = '10.5281/zenodo.' + str(number)
    return dict(id=key, relationships={'client': {'data': {'id': 'cern.zenodo'}}},
                attributes=dict(doi=key, state='findable',
                                relatedIdentifiers=[dict(relationType=relation,
                                                         relatedIdentifierType='DOI',
                                                         relatedIdentifier='10.5281/zenodo.' + str(other))],
                                titles=[dict(title='Test')], version='1',
                                dates=[dict(dateType='Issued', date='2026-01-01')],
                                types=dict(resourceTypeGeneral='Dataset'),
                                creators=[dict(nameIdentifiers=[dict(nameIdentifierScheme='ORCID',
                                                                     nameIdentifier=ORCID)])]))


class RegistryTests(unittest.TestCase):
    def http_error(self, code):
        error = urllib.error.HTTPError('url', code, 'test', {}, io.BytesIO())
        self.addCleanup(error.close)
        return error

    def setUp(self):
        self.concept = record(1, 'HasVersion', 2)
        self.version = record(2, 'IsVersionOf', 1)
        self.result = dict(meta=dict(total=2), data=[self.concept, self.version])

    def test_primary(self):
        fetch = Mock(return_value={'hits': {'total': 1, 'hits': [{'id': 2}]}})
        self.assertEqual(registry(fetch), ([{'id': 2}], 'Zenodo'))
        fetch.assert_called_once()

    def test_outage_and_pagination(self):
        fetch = Mock(side_effect=[TimeoutError(), dict(meta=dict(total=2), data=[self.version]),
                                  dict(meta=dict(total=2), data=[self.concept])])
        rows, source = registry(fetch)
        self.assertEqual(source, 'Zenodo via DataCite')
        self.assertEqual([r['doi'] for r in rows], [self.version['id']])
        self.assertEqual(rows[0]['metadata']['creators'], [{'orcid': ORCID}])
        self.assertIn('page%5Bnumber%5D=2', fetch.call_args.args[0])

    def test_incomplete_or_permanent_errors_are_not_outages(self):
        for response in [{'hits': {'total': 1, 'hits': []}},
                         self.http_error(403)]:
            fetch = Mock(side_effect=[response])
            with self.assertRaises((ValueError, urllib.error.HTTPError)):
                registry(fetch)
            fetch.assert_called_once()

    def test_no_success_if_both_sources_fail(self):
        with self.assertRaises(TimeoutError):
            registry(Mock(side_effect=[TimeoutError(), TimeoutError()]))

    def test_unpaired_duplicate_and_ambiguous_versions(self):
        for rows in ([self.concept], [self.version], [self.version, self.version],
                     [self.concept, record(2, 'IsVersionOf', 3)]):
            with self.assertRaises(ValueError):
                datacite(lambda _: dict(meta=dict(total=len(rows)), data=rows))
        self.concept['attributes']['relatedIdentifiers'] *= 2
        with self.assertRaises(ValueError):
            datacite(lambda _: self.result)

    def test_all_versions_require_reciprocal_links(self):
        other = record(3, 'IsVersionOf', 1)
        result = dict(meta=dict(total=3), data=[self.concept, self.version, other])
        with self.assertRaises(ValueError):
            datacite(lambda _: result)
        links = self.concept['attributes']['relatedIdentifiers']
        links.append(dict(links[0], relatedIdentifier=other['id']))
        rows = datacite(lambda _: result)
        self.assertEqual({r['doi'] for r in rows}, {self.version['id'], other['id']})
        self.assertEqual({r['conceptdoi'] for r in rows}, {self.concept['id']})
        with self.assertRaises(ValueError):
            datacite(lambda _: self.result)

    def test_review_extra_authors(self):
        self.version['attributes']['creators'].append(dict(nameIdentifiers=[]))
        rows, _ = registry(Mock(side_effect=[self.http_error(504), self.result]))
        self.assertEqual(rows[0]['metadata']['creators'], [{'orcid': ORCID}, {'orcid': None}])
