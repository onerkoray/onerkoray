import json
import unittest
from unittest.mock import patch

from propose import ORCID, propose
import publish_draft as draft


class Suggestions(unittest.TestCase):
    def setUp(self):
        self.key = '10.5281/zenodo.123'
        self.meta = dict(title='An archive of observations', creators=[dict(orcid=ORCID)],
                         description='<p>Monthly observations of local weather across five regions.</p>',
                         resource_type=dict(type='dataset'), publication_date='2026-01-01',
                         relations=dict(version=[dict(index=0, is_last=True)]))
        self.z = [dict(id=123, doi=self.key, submitted=True, state='done', metadata=self.meta)]
        self.ids = [{'external-id-type': 'doi', 'external-id-relationship': 'self',
                     'external-id-value': 'https://doi.org/' + self.key.upper()}]
        self.summary = {'external-ids': {'external-id': self.ids}, 'type': 'data-set',
                        'title': {'title': {'value': self.meta['title']}},
                        'publication-date': {'year': {'value': '2026'}}}
        self.groups = [{'work-summary': [self.summary]}]

    def test_dataset_description(self):
        item, = propose([], self.groups, self.z)
        self.assertEqual(item['description'], 'Monthly observations of local weather across five regions.')
        for bad in (None, 'too short', 'a'*5001, '&lt;script&gt;' + 'x'*60):
            self.meta['description'] = bad
            self.assertEqual(propose([], self.groups, self.z), [])

    def test_one_work_two_registries(self):
        result = propose([], self.groups, self.z)
        self.assertEqual([w['doi'] for w in result], [self.key])
        self.assertEqual(propose(result, self.groups, self.z), result)

    def test_ambiguous(self):
        self.assertFalse(propose([], self.groups * 2, self.z))
        self.summary['type'] = 'software'
        self.assertFalse(propose([], self.groups, self.z))
        self.summary['type'] = 'data-set'
        self.ids.append(dict(self.ids[0], **{'external-id-value': '10.1234/alt'}))
        self.assertFalse(propose([], self.groups, self.z))

    def test_similar_title_version_and_authors(self):
        old = dict(title=self.meta['title']+'!', doi='10.1234/other', date='2025', kind='Dataset')
        self.assertEqual(propose([old], self.groups, self.z), [old])
        v = self.meta['relations']['version'][0]
        v['index'] = 1
        self.assertFalse(propose([], self.groups, self.z))
        v['index'] = 0
        self.meta['creators'].append({})
        self.assertFalse(propose([], self.groups, self.z))

    def test_figshare_edition_already_present(self):
        self.ids[0]['external-id-value'] = '10.6084/m9.figshare.21.v2'
        old = dict(title='A study', doi=self.key, date='2025', kind='Dataset',
                   editions=[dict(doi='10.6084/m9.figshare.21', title='A study')])
        self.assertEqual(propose([old], self.groups, self.z, self.fail), [old])


class Draft(unittest.TestCase):
    @patch.dict('os.environ', GITHUB_REPOSITORY='onerkoray/onerkoray',
                GITHUB_REF='refs/heads/main', GITHUB_RUN_ID='1')
    @patch('publish_draft.subprocess.run')
    @patch('publish_draft.subprocess.check_output')
    @patch('publish_draft.git')
    def test_open_once_and_protect_changes(self, git, query, run):
        query.return_value = '[]'
        git.side_effect = ['base', 'base', draft.FILE, '', '', 'tree', 'commit', '']
        draft.publish()
        self.assertIn('--draft', run.call_args.args[0])
        self.assertEqual(git.call_args.args, ('push', 'origin', 'commit:refs/heads/'+draft.BRANCH))
        query.return_value = json.dumps([[dict(state='open', draft=True, number=1,
            base=dict(ref='main'), head=dict(sha='tip', ref=draft.BRANCH, label='onerkoray:'+draft.BRANCH), body=draft.MARK,
            user=dict(login='github-actions[bot]'))]])
        prefix = ['base', 'base', draft.FILE, 'tip', '', 'tip', 'base', draft.FILE]
        git.side_effect = prefix + [draft.BOT, '[]', '', '']
        draft.publish()
        run.assert_called_once()
        self.assertEqual(git.call_args.args[0], 'diff')
        git.side_effect = prefix + ['editor']
        with self.assertRaisesRegex(ValueError, 'Manual commits'):
            draft.publish()

    @patch('publish_draft.rejected', return_value={'10.1234/old'})
    def test_declined_and_merged(self, rejected):
        old = dict(state='closed', merged_at=None, number=8, body=draft.MARK,
                   user=dict(login='github-actions[bot]'))
        merged = dict(old, number=9, merged_at='2026-01-01')
        self.assertEqual(draft.route([merged, old]), (None, draft.BRANCH+'-9', {'10.1234/old'}))
        rejected.assert_called_once_with(old)
        active = dict(old, state='open', number=10, head=dict(ref=draft.BRANCH+'-9'))
        self.assertEqual(draft.route([active, old])[1], draft.BRANCH+'-9')
        with self.assertRaises(ValueError):
            draft.route([active, active])

    @patch('publish_draft.git_has_commit', return_value=True)
    @patch('publish_draft.git', return_value='ancestor')
    @patch('publish_draft.records_at')
    def test_only_new_identifiers(self, records, git, exists):
        current = dict(doi='10.1234/keep')
        records.side_effect = [[current, dict(doi='https://doi.org/10.1234/OLD')],
                               [current, dict(doi='10.1234/later')]]
        self.assertEqual(draft.rejected(dict(head=dict(sha='tip'), base=dict(sha='base'))),
                         {'10.1234/old'})
