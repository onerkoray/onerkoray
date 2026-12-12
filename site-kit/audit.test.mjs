import test from "node:test";
import assert from "node:assert/strict";
import { packages, registryProblems, siteProblems, badgeProblems, readmeProblems } from "./audit.mjs";

const rust = packages.find(p => p.name === "stunt-cli");
const npm = packages.find(p => p.name === "claimtrace");

test("nine distinct packages, including three Turkish README files", () => {
  assert.equal(packages.length, 9);
  assert.equal(new Set(packages.map(p => p.name)).size, 9);
  assert.equal(packages.flatMap(p => p.docs).length, 12);
  const cloak = packages.find(p => p.name === "cloakdb");
  assert.equal(cloak.binary, "cloak");
  assert.deepEqual(cloak.docs, ["README.md", "README.tr.md"]);
  assert.equal(rust.binary, "stunt");
  assert.equal(packages.find(p => p.name === "trueup-cli").binary, "trueup");
  for (const p of packages) {
    assert.match(p.version, /^\d+\.\d+\.\d+$/);
    const command = p.registry === "npm"
      ? "npm install --save-dev " + p.name + "@" + p.version
      : "cargo install --locked " + p.name + " --version " + p.version;
    assert.equal(p.command, command);
    assert(p.badge.includes("](" + p.image + ")](" + p.url + ")"));
  }
});

test("reject yanked crates, version drift and unexpected binaries", () => {
  const crate = { name: "stunt-cli", repository: "https://github.com/onerkoray/stuntdb", max_stable_version: rust.version };
  const version = { num: rust.version, bin_names: ["stunt"] };
  const check = (c, v) => registryProblems(rust, { crate: {...crate, ...c}, versions: [{...version, ...v}] });
  assert.deepEqual(check(), []);
  assert(check({}, {yanked:true}).length);
  assert(check({max_stable_version:"9.9.9"}).length);
  assert(check({}, {bin_names:["stunt-cli"]}).length);
});

test("reject npm deprecation, wrong repository or missing CLI", () => {
  const data = { name:"claimtrace", version:npm.version, repository:{url:"git+https://github.com/onerkoray/claimtrace.git"}, bin:{claimtrace:"cli.js"} };
  assert.deepEqual(registryProblems(npm, data), []);
  for (const change of [{deprecated:"removed"}, {repository:"https://example.org"}, {bin:{}}, {name:"other"}]) {
    assert(registryProblems(npm, {...data,...change}).length);
  }
});

test("a stale SVG or incorrect Markdown link must fail", () => {
  const svg = "<svg><title>npm: v" + npm.version + "</title></svg>";
  assert.deepEqual(badgeProblems(npm, svg), []);
  assert(badgeProblems(npm, svg.replace(npm.version, "9.9.9")).length);
  assert(badgeProblems(npm, "<html>unavailable</html>").length);
  const md = npm.badge + "\n\n```sh\n" + npm.command + "\n```";
  assert.deepEqual(readmeProblems(npm, md), []);
  assert(readmeProblems(npm, md.replace(npm.url, "https://example.org")).length);
  assert(readmeProblems(npm, md.replace(npm.command, npm.command+" --other")).length);
  const row = "| claimtrace | " + npm.badge + " | `" + npm.command + "` |";
  assert.deepEqual(readmeProblems(npm, row, true), []);
  assert(readmeProblems(npm, row.replace("claimtrace", "other"), true).length);
});

test("another project cannot satisfy a missing install block", () => {
  const block = '<a class="registry" href="' + npm.url + '"><span>npm</span><b>v' + npm.version + '</b></a><code>' + npm.command + '</code>';
  const section = '<section id="claimtrace">' + block + '</section>';
  assert.deepEqual(siteProblems(npm, section), []);
  for (const value of [npm.url, npm.command, "v" + npm.version]) {
    assert(siteProblems(npm, section.replace(value,"wrong")+block).length);
  }
  assert(siteProblems(npm, section + section).length);
});
