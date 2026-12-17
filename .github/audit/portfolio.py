"""Read public repository health. Only the profile's tracker can be changed."""
import datetime as dt
import json
import os
import sys
import time
from urllib.error import HTTPError, URLError
from urllib.parse import quote
from urllib.request import Request, urlopen

OWNER = "onerkoray"
PROFILE = f"repos/{OWNER}/{OWNER}"
TITLE = "Weekly repository audit"
MARK = "<!-- portfolio-health:v1 -->"
REPOS = """agc asof-contract blastmap chronorule civil-day-atlas claimtrace
cloakdb config-replay gird hesap-cekirdegi locale-cases onerkoray
onerkoray.github.io stormledger stuntdb translationum trilemma trueup
veri-korayoner wordtrail""".split()


def request(path, method="GET", data=None):
    req = Request("https://api.github.com/" + path, method=method,
                  data=json.dumps(data).encode() if data else None,
                  headers={"Authorization": "Bearer " + os.environ["GH_TOKEN"],
                           "Accept": "application/vnd.github+json"})
    for attempt in range(3):
        try:
            with urlopen(req, timeout=25) as response:
                return json.load(response)
        except (URLError, ConnectionError, TimeoutError) as exc:
            # Never retry a write after an ambiguous result.
            if method != "GET" or attempt == 2:
                raise
            if isinstance(exc, HTTPError) and exc.code not in (429, 500, 502, 503, 504):
                raise
            time.sleep(2 ** (attempt + 1))


def pages(path, key=None):
    sep = "&" if "?" in path else "?"
    for page in range(1, 101):
        result = request(f"{path}{sep}per_page=100&page={page}")
        items = result[key] if key else result
        yield from items
        if len(items) < 100:
            return
    raise RuntimeError("Incomplete pagination")


def tracker(item):
    return ("pull_request" not in item and item["user"]["login"] == "github-actions[bot]"
            and (item.get("body") or "").startswith(MARK))


def problem(item):
    if item["conclusion"]:
        return item["conclusion"] not in ("success", "neutral", "skipped")
    # Normal queue time is not an incident.
    start = item.get("started_at") or item.get("created_at")
    return bool(start and dt.datetime.now(dt.timezone.utc) -
                dt.datetime.fromisoformat(start) >= dt.timedelta(hours=24))


def inspect(name):
    path = f"repos/{OWNER}/{name}"
    meta = request(path)
    if meta["private"] or meta["full_name"] != f"{OWNER}/{name}":
        raise RuntimeError("Repository visibility or ownership changed")
    branch = quote(meta["default_branch"], safe="")
    sha = request(f"{path}/commits/{branch}")["sha"]
    findings = []
    for item in pages(path + "/issues?state=open"):
        number = item["number"]
        if name == OWNER and tracker(item):
            continue
        if name == "onerkoray.github.io" and number == 43:
            continue  # Permanent editorial digest.
        kind = "PR" if "pull_request" in item else "Issue"
        findings.append(f"{kind} #{number}")

    checks = list(pages(f"{path}/commits/{sha}/check-runs", "check_runs"))
    status = request(f"{path}/commits/{sha}/status")
    if any(problem(c) for c in checks) or (
            status["total_count"] and status["state"] in ("failure", "error")):
        findings.append("Commit checks")

    # Include schedules which may fail without advancing the default branch.
    # Query older workflows separately if absent from the recent window.
    active = {w["id"] for w in pages(path + "/actions/workflows", "workflows")
              if w["state"] == "active" and w["name"] != TITLE}
    latest = {}
    query = "?branch=" + branch
    for run in request(path + "/actions/runs" + query + "&per_page=100")["workflow_runs"]:
        if run["workflow_id"] in active and run["event"] not in ("pull_request", "pull_request_target"):
            latest.setdefault(run["workflow_id"], run)
    for wid in sorted(active - latest.keys()):
        runs = request(f"{path}/actions/workflows/{wid}/runs{query}&per_page=1")
        if runs["workflow_runs"]:
            latest[wid] = runs["workflow_runs"][0]
    for run in latest.values():
        if problem(run):
            findings.append("Run " + str(run["id"]))
    if not latest and not checks and not status["total_count"]:
        findings.append("No CI found")
    return sorted(findings)


def scan():
    report = {}
    for name in REPOS:
        print("Checking", name, flush=True)
        report[name] = inspect(name)
    return report


def reconcile(report):
    if set(report) != set(REPOS) or not all(isinstance(v, list) for v in report.values()):
        raise ValueError("Incomplete scan")
    rows = []
    for name in sorted(report):
        base = f"https://github.com/{OWNER}/{name}"
        for finding in report[name]:
            if finding.startswith("Run "):
                url = base + "/actions/runs/" + finding.split()[1]
            elif "#" in finding:
                url = base + "/issues/" + finding.split("#")[1]
            else:
                url = base + "/actions"
            rows.append(f"- [{name} · {finding}]({url})")
    issues = PROFILE + "/issues"
    current = [i for i in pages(issues + "?state=open") if tracker(i)]
    if len(current) > 1:
        raise RuntimeError("Multiple trackers found")
    if not rows:
        if current:
            request(issues + "/" + str(current[0]["number"]), "PATCH",
                    {"state": "closed", "state_reason": "completed"})
            return "closed"
        return "clean"
    body = MARK + "\nOpen work, failed checks or jobs pending for 24 hours.\n\n" + "\n".join(rows)
    if not current:
        request(issues, "POST", {"title": TITLE, "body": body})
        return "opened"
    if current[0]["body"] != body:
        request(issues + "/" + str(current[0]["number"]), "PATCH", {"body": body})
        return "updated"
    return "unchanged"


if __name__ == "__main__":
    if sys.argv[1:] == ["scan"]:
        report = scan()
        print(f"{len(report)} repositories, {sum(map(len, report.values()))} findings")
        if "GITHUB_OUTPUT" in os.environ:
            with open(os.environ["GITHUB_OUTPUT"], "a") as out:
                print("report=" + json.dumps(report, separators=(",", ":")), file=out)
    elif sys.argv[1:] == ["reconcile"]:
        print(reconcile(json.loads(os.environ["REPORT"])))
    else:
        raise SystemExit("Expected scan or reconcile")
