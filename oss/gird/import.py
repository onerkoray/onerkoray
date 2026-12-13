"""Run with the GIRD checkout path. Only read edition labels from the pinned public tree."""
import csv
import json
import subprocess
import sys
from pathlib import Path

revision = "949a22e8be2babada9f40e1605cfdf459be0f316"
rows = []


def read(name):
    return subprocess.check_output(
        ["git", "-C", sys.argv[1], "show", f"{revision}:{name}"]
    ).decode("utf8")


for name in ("legacy.csv", "releases.json", "expansion.json", "macro.json", "v8.json", "v9.json"):
    data = read(name)
    if name.endswith(".csv"):
        entries = csv.DictReader(data.splitlines())
    else:
        obj = json.loads(data)
        entries = obj if isinstance(obj, list) else obj["releases"]
    for item in entries:
        key = int(item["id"])
        track = item.get("track") or item["adapter"].upper()
        # Mirror build.py and expand.py for the manifests without an explicit track.
        if track == "WPP":
            track += "-JAN" if len(item["files"]) == 1 else "-MID"
        if track == "IDS" and key > 503:
            track += "-2021+"
        rows.append([track, item["period"], item["label"], name, key])

assert len({r[4] for r in rows}) == len(rows) == 369
assert len({r[0] for r in rows}) == 38
out = Path(__file__).with_name("editions.json")
out.write_text(json.dumps({"revision": revision, "editions": rows}) + "\n", encoding="utf8")
