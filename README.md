# Koray Öner

I build open-source tools in Rust and TypeScript for database reliability, test data, and reproducible research. I also publish Turkish-language work on payroll, social security, and finance.

[Open source directory](https://oss.korayoner.dev/) · Browse projects by task and try them in the browser.

## Developer Infrastructure

| Project | What it does | Try it |
| --- | --- | --- |
| [trueup](https://github.com/onerkoray/trueup) | Compare two databases row by row. Review a SQL plan and choose which changes to apply or undo. | [Browser demo](https://trueup.korayoner.dev/) · [Releases](https://github.com/onerkoray/trueup/releases) |
| [Stunt](https://github.com/onerkoray/stuntdb) | Make a smaller test database. Keep related rows together, mask sensitive fields and check the copy before writing it. | [SQLite demo](https://stunt.korayoner.dev/) |
| [CloakDB](https://github.com/onerkoray/cloakdb) | Design a masking policy in Studio. Use the self-hosted service for approvals, access controls and signed reports. | [Policy studio](https://cloakdb.korayoner.dev/) |
| [asof-contract](https://github.com/onerkoray/asof-contract) | Check which rule applied on a given date and what was known when a decision was made. Catch retroactive edits in CI. | [asof explorer](https://asof.korayoner.dev/) |
| [Config Replay](https://github.com/onerkoray/config-replay) | Compare effective configuration before and after an upgrade, including defaults you never set. | [Compare settings](https://config-replay.korayoner.dev/) · [CLI and examples](https://github.com/onerkoray/config-replay#readme) |
| [ClaimTrace](https://github.com/onerkoray/claimtrace) | Check numbers in Markdown against JSON or CSV. See which figures need an update before publishing. | [Browser demo](https://claimtrace.korayoner.dev/) |
| [Locale Cases](https://github.com/onerkoray/locale-cases) | Run the same text examples across runtimes and databases to compare search, sorting and Unicode behavior. | [Run cases](https://locale-cases.korayoner.dev/) · [Test packs](https://github.com/onerkoray/locale-cases#readme) |

## Open Data & Research

| Project | What it does | Explore |
| --- | --- | --- |
| [blastmap](https://github.com/onerkoray/blastmap) | Explore how sites depend on DNS, hosting and CDN providers. Compare measurements and trace shared dependencies. | [Explorer](https://blastmap.korayoner.dev/) · [Data releases](https://github.com/onerkoray/blastmap/releases) |
| [wordtrail](https://github.com/onerkoray/wordtrail) | Trace a word through languages, compare shared ancestors and inspect the Wiktionary evidence behind each step. | [Explorer](https://wordtrail.korayoner.dev/) · [Data releases](https://github.com/onerkoray/wordtrail/releases) |
| [Translationum](https://github.com/onerkoray/translationum) | Explore translated works across national library catalogues. Inspect matching evidence and coverage limits. | [Catalogue explorer](https://translationum.korayoner.dev/) |
| [Türkiye Verisi](https://github.com/onerkoray/veri-korayoner) | Compare international indicators for Türkiye with peer countries. Inspect sources, dates and revisions for each series. | [Veri gezgini](https://veri.korayoner.dev/) |

<details>
<summary>Install from crates.io or npm</summary>

<!-- packages:start -->
| Package | Registry | Install |
| --- | --- | --- |
| asof-contract | [![asof-contract on crates.io](https://img.shields.io/crates/v/asof-contract)](https://crates.io/crates/asof-contract) | `cargo install --locked asof-contract --version 0.4.0` |
| blastmap | [![blastmap on crates.io](https://img.shields.io/crates/v/blastmap)](https://crates.io/crates/blastmap) | `cargo install --locked blastmap --version 0.1.0` |
| claimtrace | [![claimtrace on npm](https://img.shields.io/npm/v/claimtrace)](https://www.npmjs.com/package/claimtrace) | `npm install --save-dev claimtrace@0.2.0` |
| config-replay | [![config-replay on crates.io](https://img.shields.io/crates/v/config-replay)](https://crates.io/crates/config-replay) | `cargo install --locked config-replay --version 0.2.0` |
| locale-cases | [![locale-cases on npm](https://img.shields.io/npm/v/locale-cases)](https://www.npmjs.com/package/locale-cases) | `npm install --save-dev locale-cases@0.2.0` |
| stunt-cli | [![stunt-cli on crates.io](https://img.shields.io/crates/v/stunt-cli)](https://crates.io/crates/stunt-cli) | `cargo install --locked stunt-cli --version 0.6.0` |
| trueup-cli | [![trueup-cli on crates.io](https://img.shields.io/crates/v/trueup-cli)](https://crates.io/crates/trueup-cli) | `cargo install --locked trueup-cli --version 0.8.0` |
| wordtrail | [![wordtrail on crates.io](https://img.shields.io/crates/v/wordtrail)](https://crates.io/crates/wordtrail) | `cargo install --locked wordtrail --version 0.1.0` |
<!-- packages:end -->

</details>

## Türkiye’de bordro, sosyal güvenlik ve finans

- [korayoner.dev](https://korayoner.dev/) — hesaplama araçları, mevzuat rehberleri ve araştırmalar. [Site kaynak kodu](https://github.com/onerkoray/onerkoray.github.io)
- [Hesap Çekirdeği](https://github.com/onerkoray/hesap-cekirdegi) — bordro, tazminat, emeklilik, kira geliri ve kredi hesapları için JavaScript kütüphanesi. [Bordro Motoru metodolojisi](https://korayoner.dev/bordro/)

[Hakkımda](https://korayoner.dev/hakkimda/) · [Yayınlar](https://korayoner.dev/yayinlar/) · [site-kit](https://github.com/onerkoray/onerkoray/tree/main/site-kit)
