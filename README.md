# Koray Öner

I build open-source tools for database reliability, data privacy and reproducible research. I use Rust for data processing, WebAssembly for local computation in the browser and TypeScript for interactive tools.

[Open source directory](https://oss.korayoner.dev/) · [Research and datasets](https://research.korayoner.dev/) · [ORCID](https://orcid.org/0009-0005-8730-3577) · [BibTeX](https://research.korayoner.dev/koray-oner.bib) · [Türkçe yayınlar](https://korayoner.dev/yayinlar/)

## Start with a question

| What do you need to check? | Try it in the browser |
| --- | --- |
| Could linking four releases reveal smaller groups? | [CohortFold · Compare synthetic releases](https://cohortfold.korayoner.dev/) |
| Which rows changed between two database snapshots? | [trueup · Review a SQL plan](https://trueup.korayoner.dev/) |
| Would revised data change a published conclusion? | [Veribind · Replay a claim](https://veribind.korayoner.dev/) |
| How would a different supplier affect origin and cost? | [OriginDAG · Compare suppliers](https://origindag.korayoner.dev/) |

## Featured project · CohortFold

In a synthetic cohort of 108 people, the fourth release puts six people in groups smaller than five. Combining all four releases puts 49 people in such groups. Explore the comparison, then open the workspace to inspect the grouping rules.

[Open Studio](https://cohortfold.korayoner.dev/studio.html#history) · [Source code](https://github.com/onerkoray/CohortFold) · [View releases and downloads](https://github.com/onerkoray/CohortFold/releases)

## Project directory

<details>
<summary><strong>Databases and privacy</strong> · 7 projects</summary>

| Project | What it does | Explore |
| --- | --- | --- |
| [BatchRift](https://github.com/onerkoray/batchrift) | Replay the same events in different batches. Find where an incremental dbt model diverges from a full refresh on DuckDB or PostgreSQL. | [Try the demo](https://batchrift.korayoner.dev/) · [24-hour report](https://github.com/onerkoray/batchrift/blob/main/evidence/v10/day/BatchRift-1.0.0-24h-Verification.md) |
| [PgChangeProof](https://github.com/onerkoray/pgchangeproof) | Rehearse a migration on PostgreSQL 16, 17 and 18. Compare statement order, reader latency and signed lab evidence in the interactive preview. | [Try the demo](https://pgchangeproof.korayoner.dev/) · [Preview 2](https://github.com/onerkoray/pgchangeproof/releases/tag/v2.4.0-preview.2) |
| [SQL Witness](https://github.com/onerkoray/sql-witness) | Trace changes across SQLite and PostgreSQL queries. Monitor PostgreSQL WAL across databases, review historical impact and export Prometheus metrics. | [Browser demo](https://sqlwitness.korayoner.dev/) · [Releases](https://github.com/onerkoray/sql-witness/releases) |
| [trueup](https://github.com/onerkoray/trueup) | Compare SQLite or CSV files in your browser. Review changed rows, choose which fixes to keep and download the SQL plan. | [Browser demo](https://trueup.korayoner.dev/) · [Releases](https://github.com/onerkoray/trueup/releases) |
| [Config Replay](https://github.com/onerkoray/config-replay) | Compare effective PostgreSQL, MySQL or MariaDB settings across upgrades. Export the settings you want to keep. | [Compare settings](https://config-replay.korayoner.dev/) · [CLI and examples](https://github.com/onerkoray/config-replay#readme) |
| [Stunt](https://github.com/onerkoray/stuntdb) | Copy a subset of related rows across five database engines. Verify the masked copy before writing, then refresh only what changed. | [SQLite demo](https://stunt.korayoner.dev/) |
| [CloakDB](https://github.com/onerkoray/cloakdb) | Preview masking rules in Studio. On your own server, approve runs, generate synthetic data from a schema and verify signed reports. | [Policy studio](https://cloakdb.korayoner.dev/) |
| [CohortFold](https://github.com/onerkoray/CohortFold) | Compare small groups across successive data releases. Inspect links, simulate privacy and utility trade-offs and verify evidence locally with synthetic data. | [Explore releases](https://cohortfold.korayoner.dev/) |

</details>

<details>
<summary><strong>Verification and decision tools</strong> · 8 projects</summary>

| Project | What it does | Explore |
| --- | --- | --- |
| [ClaimTrace](https://github.com/onerkoray/claimtrace) | Check figures in Markdown against JSON or CSV. Find every page that cites a stale value and preview the fix. | [Browser demo](https://claimtrace.korayoner.dev/) |
| [Veribind](https://github.com/onerkoray/veribind) | Replay published claims against dated releases and see whether their conclusions changed. Explore 50 examples, then check your own files in Studio. | [Open dashboard](https://veribind.korayoner.dev/) |
| [asof-contract](https://github.com/onerkoray/asof-contract) | Look up a rule by effective date and recording date. Explain the result, chart its history and catch retroactive edits in CI. | [asof explorer](https://asof.korayoner.dev/) |
| [ChronoRule](https://github.com/onerkoray/chronorule) | Replay a decision using the records available on two dates. See which revisions cancel out and verify the result in your browser. | [Open dashboard](https://chronorule.korayoner.dev/) · [Research preview](https://research.korayoner.dev/#chronorule) |
| [Locale Cases](https://github.com/onerkoray/locale-cases) | Test case mapping, search and sorting with locale-specific examples. Compare browser results with Python and database outputs. | [Run cases](https://locale-cases.korayoner.dev/) · [Test packs](https://github.com/onerkoray/locale-cases#readme) |
| [OriginDAG](https://github.com/onerkoray/OriginDAG) | Compare suppliers across four industries. Trace how a component changes origin, duty, cost and delivery. The demo uses recorded examples. The engine stays private. | [Run the demo](https://origindag.korayoner.dev/) · [Working paper](https://doi.org/10.5281/zenodo.25530469) |
| [MarginDAG](https://oss.korayoner.dev/#margindag) | Test usage-based prices against how customers use the product. See where a contract loses money and which price change restores the margin. The demo uses recorded examples. The engine stays private. | [Run the demo](https://margindag.korayoner.dev/) · [Sample report](https://margindag.korayoner.dev/report.html) |
| [ResilDAG](https://oss.korayoner.dev/#resildag) | Fail one supplier and follow the shortage through the network. Compare extra stock and contracts within a budget. The demo uses recorded examples. The engine stays private. | [Run the demo](https://resildag.korayoner.dev/) · [Sample report](https://resildag.korayoner.dev/report.html) |

</details>

<details>
<summary><strong>Open data and research</strong> · 9 projects</summary>

| Project | What it does | Explore |
| --- | --- | --- |
| [blastmap](https://github.com/onerkoray/blastmap) | Trace shared DNS, hosting and CDN dependencies. Compare snapshots to see which sites changed providers. | [Explorer](https://blastmap.korayoner.dev/) · [Data releases](https://github.com/onerkoray/blastmap/releases) |
| [GIRD](https://github.com/onerkoray/gird) | Explore 81 indicator series online, compare revisions across editions and open a local GIRD archive. | [Explore](https://gird.korayoner.dev/) |
| [AGC](https://github.com/onerkoray/agc) | Compare 1912 cable rates with weekly wages or decode printed telegram counts in a fictional ledger. | [Try the reader](https://agc.korayoner.dev/) |
| [Civil Day Atlas](https://github.com/onerkoray/civil-day-atlas) | Explore 6,381,648 local dates in 312 time zones. See how clock changes and time zone revisions affect daily weather statistics. | [Open atlas](https://civilday.korayoner.dev/) · [Data and methods](https://civilday.korayoner.dev/Resources.html) |
| [Translationum](https://github.com/onerkoray/translationum) | Compare translated works in the French and German national library catalogues. Follow the evidence from a proposed match to the original records. | [Catalogue explorer](https://translationum.korayoner.dev/) |
| [wordtrail](https://github.com/onerkoray/wordtrail) | Trace a word back through Wiktionary, find a shared ancestor and distinguish recorded links from inferred ones. | [Explorer](https://wordtrail.korayoner.dev/) · [Data releases](https://github.com/onerkoray/wordtrail/releases) |
| [StormLedger](https://github.com/onerkoray/stormledger) | Compare pressure, wind and centre position estimates from different agencies for the same tropical cyclone at the same time. | [Open explorer](https://stormledger.korayoner.dev/) · [Atlas PDF](https://stormledger.korayoner.dev/atlas.pdf) |
| [Trilemma](https://github.com/onerkoray/trilemma) | Work through Bostrom's simulation argument with your own estimates. Compare SSA and SIA, the 2011 patch and Kipping's model, with every source cited. | [Open site](https://trilemma.korayoner.dev/) · [Publications](https://trilemma.korayoner.dev/publications/) · [Report](https://trilemma.korayoner.dev/report.pdf) |
| [Türkiye Verisi](https://github.com/onerkoray/veri-korayoner) | Compare Türkiye with peer countries. In the Data Explorer, check the first archived value against the latest revision and follow the source. | [Veri gezgini](https://veri.korayoner.dev/) |

</details>

## Published packages

<details>
<summary>Install from crates.io or npm</summary>

<!-- packages:start -->
| Package | Registry | Install |
| --- | --- | --- |
| asof-contract | [![asof-contract on crates.io](https://img.shields.io/crates/v/asof-contract)](https://crates.io/crates/asof-contract) | `cargo install --locked asof-contract --version 0.4.0` |
| blastmap | [![blastmap on crates.io](https://img.shields.io/crates/v/blastmap)](https://crates.io/crates/blastmap) | `cargo install --locked blastmap --version 0.1.0` |
| claimtrace | [![claimtrace on npm](https://img.shields.io/npm/v/claimtrace)](https://www.npmjs.com/package/claimtrace) | `npm install --save-dev claimtrace@0.2.0` |
| cloakdb | [![cloakdb on crates.io](https://img.shields.io/crates/v/cloakdb)](https://crates.io/crates/cloakdb) | `cargo install --locked cloakdb --version 0.8.2` |
| config-replay | [![config-replay on crates.io](https://img.shields.io/crates/v/config-replay)](https://crates.io/crates/config-replay) | `cargo install --locked config-replay --version 0.2.0` |
| locale-cases | [![locale-cases on npm](https://img.shields.io/npm/v/locale-cases)](https://www.npmjs.com/package/locale-cases) | `npm install --save-dev locale-cases@0.2.0` |
| stunt-cli | [![stunt-cli on crates.io](https://img.shields.io/crates/v/stunt-cli)](https://crates.io/crates/stunt-cli) | `cargo install --locked stunt-cli --version 0.6.0` |
| trueup-cli | [![trueup-cli on crates.io](https://img.shields.io/crates/v/trueup-cli)](https://crates.io/crates/trueup-cli) | `cargo install --locked trueup-cli --version 0.8.2` |
| wordtrail | [![wordtrail on crates.io](https://img.shields.io/crates/v/wordtrail)](https://crates.io/crates/wordtrail) | `cargo install --locked wordtrail --version 0.1.0` |
<!-- packages:end -->

</details>

## Türkiye’de bordro, sosyal güvenlik ve finans

- [korayoner.dev](https://korayoner.dev/) — hesaplama araçları, mevzuat rehberleri ve araştırmalar. [Site kaynak kodu](https://github.com/onerkoray/onerkoray.github.io)
- [Hesap Çekirdeği](https://github.com/onerkoray/hesap-cekirdegi) — bordro, tazminat, emeklilik, kira geliri ve kredi hesapları için JavaScript kütüphanesi. [Bordro Motoru metodolojisi](https://korayoner.dev/bordro/)

[Hakkımda](https://korayoner.dev/hakkimda/) · [Yayınlar](https://korayoner.dev/yayinlar/) · [site-kit](https://github.com/onerkoray/onerkoray/tree/main/site-kit)

## Security

Found a security issue? Please use the affected project's security policy. For this profile or shared site assets, [report it privately](https://github.com/onerkoray/onerkoray/blob/main/SECURITY.md).
