// Read public release metadata. Never execute commands from a remote README.
import {readFileSync, writeFileSync} from "node:fs";
import assert from "node:assert/strict";
import {setTimeout as wait} from "node:timers/promises";
import {packages, registryProblems, readmeProblems} from "./audit.mjs";

async function get(url, json = false) {
  const res = await fetch(url, {headers: {"User-Agent": "onerkoray/release-sync (+https://oss.korayoner.dev)"}, signal: AbortSignal.timeout(30000)});
  if (!res.ok) throw Error(url + " returned " + res.status);
  return json ? res.json() : res.text();
}

const file = "site-kit/packages.mjs";
let source = readFileSync(file, "utf8");
const targets = packages.filter(p => ["trueup-cli", "cloakdb"].includes(p.name));
assert.equal(targets.length, 2);
for (const p of targets) {
  const data = await get("https://crates.io/api/v1/crates/" + p.name, true);
  await wait(1100);
  const version = data.crate.max_stable_version;
  assert.match(version, /^\d+\.\d+\.\d+$/);
  const candidate = {...p, version, command: p.command.replace(p.version, version)};
  assert.deepEqual(registryProblems(candidate, data), []);
  if (version === p.version) continue;
  const before = p.version.split(".").map(Number);
  const delta = version.split(".").map((n,i) => Number(n) - before[i]).find(n => n);
  assert(delta > 0, "Refusing a downgrade");
  for (const doc of p.docs) {
    const md = await get("https://raw.githubusercontent.com/" + p.repo + "/main/" + doc);
    assert.deepEqual(readmeProblems(candidate, md), []);
  }
  const tag = "v" + version;
  const release = await get("https://api.github.com/repos/" + p.repo + "/releases/tags/" + tag, true);
  assert(!release.draft && !release.prerelease && release.tag_name === tag);
  const names = new Set(release.assets.filter(a => a.state === "uploaded").map(a => a.name));
  assert.equal([...names].filter(n => /\.(zip|tar\.gz)$/.test(n) && names.has(n + ".sha256")).length, 4);
  const old = `"${p.name}", "${p.version}"`;
  assert.equal(source.split(old).length, 2);
  source = source.replace(old, old.replace(p.version, version));
  console.log(p.name, p.version, "->", version);
}
if (source !== readFileSync(file, "utf8")) writeFileSync(file, source);
