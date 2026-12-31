import json
from pathlib import Path
import unittest
from contextlib import redirect_stdout
import io
from unittest.mock import Mock

from audit import temporary
import licenses as lic


class LicenceTests(unittest.TestCase):
    def setUp(self):
        works = json.loads(Path(__file__).with_name('works.json').read_text(encoding='utf8'))
        self.data = {w['doi']: w for w in works if w['kind'] == 'Dataset'}
        self.gird = self.data[lic.GIRD]

    def test_visible_and_structured(self):
        path = Path('dist/research.html')
        if not path.exists():
            self.skipTest('Build Research first')
        page = path.read_text(encoding='utf8')
        self.assertEqual([], lic.page(self.data.values(), page))
        for text in ('Data licence:', 'id="gird-r8-rights"', '"license"', 'CC BY-SA 4.0</a>'):
            with self.subTest(text=text):
                self.assertTrue(lic.page(self.data.values(), page.replace(text, '"removed"')))

    def test_figshare(self):
        w = self.data[lic.FIG]
        file = dict(id=1, name='README-Earth-Afterlight.txt', size=100, is_link_only=False,
                    download_url='https://ndownloader.figshare.com/files/1')
        article = dict(version=1, doi=lic.FIG+'.v1', files=[file], license={'name': None})
        line = 'Country statistics licence: CC BY 4.0'

        def check(text):
            return lic.figshare(w, Mock(side_effect=[json.dumps(article), text]))

        self.assertTrue(check(line))
        for invalid in ('', line+'\n'+line, line+' NC'):
            self.assertFalse(check(invalid))
        article['license']['name'] = 'CC0'
        self.assertFalse(check(line))
        article.update(license=None, version=2)
        self.assertFalse(check(line))

    def test_release_inventory(self):
        w = self.data[lic.INVENTORY]
        meta = dict(doi=lic.INVENTORY+'.v1', state='findable',
                    rightsList=[dict(rightsIdentifier='cc-by-4.0', rightsUri=w['license']+'legalcode')])

        def check():
            read = Mock(return_value=json.dumps(dict(data=dict(attributes=meta))))
            result = lic.sources([w], [], read, temporary, [])
            read.assert_called_once_with('https://api.datacite.org/dois/'+lic.INVENTORY+'.v1')
            return result

        self.assertEqual([], check())
        meta['doi'] = lic.INVENTORY+'.v2'
        self.assertTrue(check())
        meta.update(doi=lic.INVENTORY+'.v1', rightsList=[])
        self.assertTrue(check())

    def test_components(self):
        w = self.gird
        terms = w['componentTerms']
        text = ' '.join(t['text'] for t in terms)+' See '+terms[-1]['url']+'. '+w['rightsScope']
        rights = dict(title={'en': w['licenseLabel']}, description={'en': text})
        meta = dict(version=w['version'], copyright=w['rightsNote'], rights=[rights])
        self.assertTrue(lic.component_record(w, meta))
        for t in terms:
            rights['description']['en'] = text.replace(t['text'], '')
            self.assertFalse(lic.component_record(w, meta))

    def test_service_failure(self):
        w = self.gird
        rights = [{'rights': w['licenseLabel']}, {'rights': w['rightsNote']}]
        record = dict(doi=lic.GIRD, metadata={}, rightsList=rights)
        stats = []
        read = Mock(side_effect=TimeoutError())
        with redirect_stdout(io.StringIO()):
            self.assertEqual([], lic.sources([w], [record], read, temporary, stats))
        self.assertIn('pending', stats[0])
        rights.pop()
        with redirect_stdout(io.StringIO()):
            self.assertTrue(lic.sources([w], [record], read, temporary, []))

    def test_sharealike(self):
        w = self.data['10.5281/zenodo.25034693']
        record = dict(doi=w['doi'], metadata={'license': {'id': 'cc-by-4.0'}})
        self.assertTrue(lic.sources([w], [record], Mock(), temporary, []))
        rights = dict(rightsIdentifier='cc-by-sa-4.0', rightsUri=w['license']+'legalcode')
        self.assertTrue(lic.deposited(w, [rights]))
        rights['rightsIdentifier'] = 'cc-by-4.0'
        self.assertFalse(lic.deposited(w, [rights]))
