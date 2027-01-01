# Research citation audit

The [workflow](https://github.com/onerkoray/onerkoray/actions/workflows/research.yml) runs daily at 05:43 UTC, on demand and on changes to the directory. Pull requests use offline checks. Main updates also check the deployed site after a short deployment window.

Run locally from the repository root with Node 22 and Python 3.11 or later.

```sh
node oss/build.mjs
python3 -B -m unittest discover -s oss/research -p 'test_*.py'
python3 -B oss/research/audit.py --live
```

Use `--offline` alone to check the build without network access. The audit needs no credentials. Review failed runs in the Actions summary. An API failure or incomplete response requires a retry before editing the catalogue.

- Compare public ORCID self DOIs with every primary and alternate DOI in `works.json`. A group can have multiple sources. An English edition may have a separate ORCID group. Review works without DOIs manually.
- Zenodo discovery uses the creator ORCID and includes all published versions. Drafts, private records and works missing that creator identifier are outside the search. Preserve older DOI links when adding snapshots.
- Each weekly Blastmap snapshot has its own observations and citation. Give it a separate dataset row with the exact version, release URL and version DOI. Set `seriesDoi` to the shared Zenodo concept DOI. The audit verifies the series and rejects duplicate versions.
- Add a new primary row only for a distinct work. Put parallel deposits and translations under `editions`. Use `citationType` for Zenodo papers. Review additional authors before changing the single-author template.
- The workflow checks citation buttons, DOI links and one BibTeX entry per primary row. It never edits profiles, merges records or publishes releases.

## Draft updates

The scheduled job first reads Blastmap's public weekly index. It adds missing
weekly snapshots only after independent Zenodo and DataCite checks. The job
commits just the catalogue and checks the deployed citations. An existing
date or DOI conflict stops the update. The normal public ORCID audit follows.

A scheduled audit with missing DOIs or a manual run on main starts a second job.
The audit stays red while findings remain. Only the final publishing step receives
the repository token. It can push the catalogue to `codex/research-citations`
and open one draft PR. Review and merge manually. No new secrets are needed.

Only distinct single-author first deposits with matching creator ORCID or verified
Figshare and SSRN records are proposed. Review translations, similar titles,
grouped identifiers, later Zenodo versions and unsupported records in the summary.
Check language, links and author credit before merging. A manually edited or
non-draft PR stops automation. Closing an unmerged draft excludes its added DOIs from future proposals.
The publisher reads the closed pull ref and compares it with its merge base.
A distinct work starts a fresh draft on a branch suffixed with the previous PR number.
Keep the automation marker in the PR body. To include a declined DOI later, add it
manually to the catalogue. The audit still reports omissions independently.

### Registry availability

If Zenodo times out or returns a transient service error after retries, the audit queries
DataCite for the creator ORCID under the Zenodo client. It requires a complete listing
and reciprocal concept/version DOI pairs. Ambiguous versions require a direct Zenodo
check. The report identifies the source used. No cached catalogue is substituted.

The DOI index can lag behind Zenodo. Draft creation is disabled on fallback runs.
The next run tries Zenodo first. Check the summary before treating a clean fallback
as evidence that the Zenodo service has recovered.

## Dataset licences

The citation audit checks each dataset by DOI in the built page and, with
`--live`, on Research. The disclosure and JSON-LD must agree with works.json.
Online checks reuse Zenodo search results and compare GIRD R8 against its
full rights export, including the source terms and copyright notice.
For Earth Afterlight the versioned Figshare README governs country statistics.
Only that text file is read. Conflicting API licence metadata fails the audit.

During a temporary Zenodo outage the DataCite check covers standard licences
and the GIRD rights title and copyright. If the full export is unavailable,
the run warns that component verification remains pending. Check the next
online run for a complete comparison. Review discrepancies manually before
changing any licence.
