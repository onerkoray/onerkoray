// Read-only checks. Never execute commands or load code from a README or registry.
import { appendFileSync, readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { setTimeout as sleep } from "node:timers/promises";
import { FAMILY, HUB } from "./kit.mjs";
import { installation } from "./packages.mjs";

export const packages = FAMILY.flatMap(project => {
  const pkg = installation(project);
  if (!pkg) return [];
  const binary = pkg.name === "cloakdb" ? "cloak" : pkg.name.replace(/-cli$/, "");
  const docs = ["README.md"];
  if (["trueup", "stuntdb", "cloakdb"].includes(project.repo.split("/")[1])) docs.push("README.tr.md");
  return [{ ...pkg, binary, docs, id: project.id, repo: project.repo }];
});

export function registryProblems(p, data) {
  const npm = p.registry === "npm";
  const item = npm ? data : data.crate;
  const latest = npm ? item.version : item.max_stable_version;
  const url = (item.repository?.url ?? item.repository ?? "").replace(/^git\+/, "").replace(/\.git$/, "");
  const release = npm ? item : data.versions.find(v => v.num === p.version);
  const errors = [];
  if (item.name !== p.name || url !== "https://github.com/" + p.repo) errors.push("package or repository mismatch");
  if (latest !== p.version) errors.push("expected " + p.version + ", registry reports " + latest);
  if (!release || release.yanked || release.deprecated) errors.push("release unavailable or deprecated");
  else if (npm ? !release.bin?.[p.binary] : !release.bin_names?.includes(p.binary)) errors.push("missing executable " + p.binary);
  return errors;
}

export function readmeProblems(p, md, profile = false) {
  const lines = md.split(/\r?\n/);
  if (profile) {
    const row = lines.filter(line => line.startsWith("| " + p.name + " |"));
    return row.length === 1 && row[0].includes(p.badge) && row[0].includes("`" + p.command + "`")
      ? [] : ["missing or inconsistent package row"];
  }
  const errors = [];
  if (!md.includes(p.badge)) errors.push("missing registry badge or wrong link");
  if (!lines.some(line => line.trim() === p.command)) errors.push("expected " + p.command);
  return errors;
}

export function siteProblems(p, html) {
  const sections = html.split('<section id="' + p.id + '"');
  if (sections.length !== 2) return ["missing or duplicate project section"];
  const section = sections[1].split("</section>")[0];
  const errors = [];
  if (!section.includes('class="registry" href="' + p.url + '"')) errors.push("registry link mismatch");
  if (!section.includes("<span>" + p.registry + "</span><b>v" + p.version + "</b>")) errors.push("badge mismatch");
  if (!section.includes("<code>" + p.command + "</code>")) errors.push("install command mismatch");
  return errors;
}

export function badgeProblems(p, svg) {
  const title = svg.match(/<title>([^<]*)<\/title>/)?.[1];
  return title === p.registry + ": v" + p.version ? [] : ["badge unavailable or stale"];
}

async function get(url) {
  for (let attempt = 0; ; attempt++) {
    let response;
    try {
      response = await fetch(url, {
        signal: AbortSignal.timeout(15000),
        headers: { "User-Agent": "onerkoray-package-audit (https://github.com/onerkoray/onerkoray)" }
      });
      if (response.ok) return await response.text();
      await response.body?.cancel();
    } catch (err) {
      if (attempt >= 2) throw new Error(err.cause?.code || err.name);
    }
    const status = response?.status;
    if (attempt >= 2 || (status && status < 500 && status !== 429)) throw new Error("HTTP " + status);
    await sleep(2000 * (attempt + 1));
  }
}

async function audit() {
  const profile = readFileSync("README.md", "utf8");
  const rows = ["## Package audit", "", "| Package | Version | Result |", "| --- | --- | --- |"];
  let failures = 0;
  const site = await get(HUB.url).catch(error => error);
  for (const p of packages) {
    const errors = [];
    async function check(label, run) {
      try {
        for (const problem of await run()) errors.push(label + " — " + problem);
      } catch (err) {
        errors.push(label + " — " + (err instanceof SyntaxError ? "invalid response" : err.message));
      }
    }
    const npm = p.registry === "npm";
    const registry = npm ? "https://registry.npmjs.org/" + p.name + "/latest" : "https://crates.io/api/v1/crates/" + p.name;
    await check(p.registry, async () => registryProblems(p, JSON.parse(await get(registry))));
    await check("Shields", async () => badgeProblems(p, await get(p.image)));
    for (const file of p.docs) {
      await check(file, async () => readmeProblems(p, await get("https://raw.githubusercontent.com/" + p.repo + "/main/" + file)));
    }
    await check("profile", () => readmeProblems(p, profile, true));
    await check("directory", () => {
      if (site instanceof Error) throw site;
      return siteProblems(p, site);
    });
    if (errors.length) failures++;
    const result = errors.length ? errors.join(" · ") : "OK";
    console.log(p.name, p.version, result);
    rows.push("| [" + p.name + "](" + p.url + ") | " + p.version + " | " + result.replace(/[|<>\r\n]/g, " ") + " |");
    if (!npm) await sleep(1050);
  }
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, rows.join("\n") + "\n");
  if (failures || packages.length !== 9) process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await audit();
