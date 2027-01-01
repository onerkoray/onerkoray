"""Synchronize verified Blastmap citations without copying external prose."""

from datetime import date
import json
from pathlib import Path
import re

from audit import ORCID, catalog, read

INDEX = "https://raw.githubusercontent.com/onerkoray/blastmap/main/docs/weekly.json"
CATALOG = Path("oss/research/works.json")
SERIES = "10.5281/zenodo.25034197"
TITLE = "blastmap: weekly snapshots of the web's DNS, CDN, hosting and certificate dependencies"


def fetch(url):
    return json.loads(read(url))


def verify(day, key, load):
    zen = load("https://zenodo.org/api/records/" + key.split(".")[-1])
    meta = zen["metadata"]
    dc = load("https://api.datacite.org/dois/" + key)["data"]["attributes"]
    if not (zen["doi"] == dc["doi"] == key and zen["conceptdoi"] == SERIES
            and zen["submitted"] and zen["state"] == "done" and dc["state"] == "findable"
            and meta["access_right"] == "open" and meta["license"]["id"] == "cc-by-4.0"
            and meta["resource_type"]["type"] == "dataset" and dc["types"]["resourceTypeGeneral"] == "Dataset"
            and meta["version"] == meta["publication_date"] == dc["version"] == day
            and meta["title"] == dc["titles"][0]["title"] == TITLE
            and [c.get("orcid") for c in meta["creators"]] == [ORCID]
            and len(dc["creators"]) == 1
            and any(i["nameIdentifierScheme"] == "ORCID" and i["nameIdentifier"].removeprefix("https://orcid.org/") == ORCID
                    for i in dc["creators"][0]["nameIdentifiers"])
            and [r["relatedIdentifier"] for r in dc["relatedIdentifiers"] if r["relationType"] == "IsVersionOf"] == [SERIES]):
        raise ValueError("Unconfirmed weekly version " + day)


def additions(works, index, load=fetch):
    errors = []
    known = catalog(works, errors)
    if errors or not index or len(set(index.values())) != len(index):
        raise ValueError("Invalid catalogue or weekly index")
    for w in works:
        if w.get("seriesDoi") == SERIES and w["version"] >= "2026-12-14" and index.get(w["version"]) != w["doi"]:
            raise ValueError("Existing weekly citation changed or missing")
    rows = []
    for day, key in sorted(index.items(), reverse=True):
        if (date.fromisoformat(day).isoformat() != day or day < "2026-12-14"
                or not re.fullmatch(r"10\.5281/zenodo\.[0-9]+", key) or key == SERIES):
            raise ValueError("Invalid weekly identifier")
        if key in known:
            if known[key].get("seriesDoi") != SERIES or known[key].get("version") != day:
                raise ValueError("DOI belongs to another record")
            continue
        verify(day, key, load)
        rows.append(dict(title=TITLE, kind="Dataset", date=day, version=day, doi=key, seriesDoi=SERIES,
                         source="https://github.com/onerkoray/blastmap/releases/tag/snapshot-" + day,
                         description=f"Weekly Blastmap snapshot for {day}. The archive contains the observations "
                                     "and measurement manifest. A separate SHA-256 file verifies the archive.",
                         license="https://creativecommons.org/licenses/by/4.0/", licenseLabel="CC BY 4.0"))
    return rows


if __name__ == "__main__":
    current = CATALOG.read_text(encoding="utf-8")
    works = json.loads(current)
    rows = additions(works, fetch(INDEX))
    if rows:
        if not current.startswith("[\n"):
            raise ValueError("Review catalogue formatting")
        prefix = json.dumps(rows, ensure_ascii=False, indent=2).removesuffix("\n]")
        updated = prefix + ",\n" + current[2:]
        if json.loads(updated) != rows + works:
            raise ValueError("Unexpected catalogue changes")
        CATALOG.write_text(updated, encoding="utf-8", newline="\n")
    print(f"New weekly citations: {len(rows)}")
