# Research citation audit

The read-only [workflow](https://github.com/onerkoray/onerkoray/actions/workflows/research.yml) runs daily at 05:43 UTC, on demand and on changes to the directory. Pull requests use offline checks. Main updates also check the deployed site after a short deployment window.

Run locally from the repository root with Node 22 and Python 3.11 or later.

```sh
node oss/build.mjs
python3 -B -m unittest discover -s oss/research -p test_audit.py
python3 -B oss/research/audit.py --live
```

Use `--offline` alone to check the build without network access. The audit needs no credentials. Review failed runs in the Actions summary. An API failure or incomplete response requires a retry before editing the catalogue.

- Compare public ORCID self DOIs with every primary and alternate DOI in `works.json`. A group can have multiple sources. An English edition may have a separate ORCID group. Review works without DOIs manually.
- Zenodo discovery uses the creator ORCID and latest published records. Drafts, private records and works missing that creator identifier are outside the search. Check the version DOI against the source before replacing an older edition. Preserve old citation links when changing versions.
- Add a new primary row only for a distinct work. Put parallel deposits and translations under `editions`. Use `citationType` for Zenodo papers. Review additional authors before changing the single-author template.
- The workflow checks citation buttons, DOI links and one BibTeX entry per primary row. It never edits profiles, merges records or publishes releases.
