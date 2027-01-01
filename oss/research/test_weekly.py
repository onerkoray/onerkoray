import json
import unittest
from unittest.mock import Mock

from weekly import additions, CATALOG, ORCID, SERIES, TITLE

DAY = "2026-12-28"
KEY = "10.5281/zenodo.25862754"


class Weekly(unittest.TestCase):
    def setUp(self):
        self.works = json.loads(CATALOG.read_text(encoding="utf-8"))
        self.index = {w["version"]: w["doi"] for w in self.works
                      if w.get("seriesDoi") == SERIES and w["version"] >= "2026-12-14"}
        self.before = [w for w in self.works if w["doi"] != KEY]
        self.zen = dict(doi=KEY, submitted=True, state="done", conceptdoi=SERIES,
                        metadata=dict(title=TITLE, version=DAY, publication_date=DAY,
                                      creators=[dict(orcid=ORCID)], access_right="open",
                                      resource_type=dict(type="dataset"), license=dict(id="cc-by-4.0")))
        self.dc = dict(doi=KEY, state="findable", version=DAY, types=dict(resourceTypeGeneral="Dataset"),
                       creators=[dict(nameIdentifiers=[dict(nameIdentifierScheme="ORCID", nameIdentifier=ORCID)])],
                       titles=[dict(title=TITLE)], relatedIdentifiers=[
                           dict(relationType="IsVersionOf", relatedIdentifier=SERIES)])

    def test_add_once(self):
        load = Mock(side_effect=[self.zen, {"data": {"attributes": self.dc}}])
        rows = additions(self.before, self.index, load)
        self.assertEqual(rows, [w for w in self.works if w["doi"] == KEY])
        self.assertEqual(additions(rows + self.before, self.index, load), [])
        self.assertEqual(load.call_count, 2)

    def test_unverified_or_conflicting_versions(self):
        for dc in [dict(self.dc, state="registered"), dict(self.dc, creators=[]),
                   dict(self.dc, relatedIdentifiers=[]), dict(self.dc, version="1")]:
            with self.assertRaises(ValueError):
                additions(self.before, self.index, Mock(side_effect=[self.zen, {"data": {"attributes": dc}}]))
        for index in [{}, {**self.index, DAY: SERIES}, {**self.index, "2026-12-31": KEY},
                      {**self.index, "2026-12-31": "https://example.org/"}]:
            with self.assertRaises(ValueError):
                additions(self.works, index, Mock())
