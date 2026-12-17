import unittest
from unittest.mock import patch

import portfolio as p


class PortfolioTest(unittest.TestCase):
    def setUp(self):
        self.report = {name: [] for name in p.REPOS}
        self.bot = {"number": 71, "body": p.MARK, "user": {"login": "github-actions[bot]"}}

    @patch("portfolio.request")
    def test_lifecycle(self, api):
        api.return_value = []
        self.assertEqual(p.reconcile(self.report), "clean")
        self.report["agc"] = ["PR #7"]
        self.assertEqual(p.reconcile(self.report), "opened")
        self.assertEqual(api.call_args.args[1], "POST")
        self.bot["body"] = api.call_args.args[2]["body"]
        api.return_value = [self.bot]
        self.assertEqual(p.reconcile(self.report), "unchanged")
        self.assertEqual(api.call_args.args[0].split("?")[0], p.PROFILE + "/issues")
        self.report["gird"] = ["Run 123"]
        self.assertEqual(p.reconcile(self.report), "updated")
        self.assertEqual(api.call_args.args[:2], (p.PROFILE + "/issues/71", "PATCH"))
        self.report["agc"] = self.report["gird"] = []
        self.assertEqual(p.reconcile(self.report), "closed")
        self.assertEqual(api.call_args.args[2]["state"], "closed")

    @patch("portfolio.request")
    def test_incomplete_scan_cannot_close(self, api):
        self.report.pop("agc")
        with self.assertRaises(ValueError):
            p.reconcile(self.report)
        api.assert_not_called()

    def test_only_own_issue(self):
        self.assertTrue(p.tracker(self.bot))
        self.assertFalse(p.tracker(dict(self.bot, user={"login": "other"})))
        self.assertFalse(p.tracker(dict(self.bot, pull_request={})))

    def test_queue_and_conclusions(self):
        self.assertFalse(p.problem({"conclusion": None, "created_at": "2099-01-01T00:00:00Z"}))
        self.assertTrue(p.problem({"conclusion": None, "created_at": "2020-01-01T00:00:00Z"}))
        self.assertTrue(p.problem({"conclusion": "failure"}))
        self.assertFalse(p.problem({"conclusion": "skipped"}))
