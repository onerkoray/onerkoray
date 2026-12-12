// Registry releases only. The key is the repository slug from FAMILY.
const releases = {
  "trueup": ["crates.io", "trueup-cli", "0.8.1"],
  "locale-cases": ["npm", "locale-cases", "0.2.0"],
  "claimtrace": ["npm", "claimtrace", "0.2.0"],
  "asof-contract": ["crates.io", "asof-contract", "0.4.0"],
  "config-replay": ["crates.io", "config-replay", "0.2.0"],
  "cloakdb": ["crates.io", "cloakdb", "0.8.1"],
  "stuntdb": ["crates.io", "stunt-cli", "0.6.0"],
  "blastmap": ["crates.io", "blastmap", "0.1.0"],
  "wordtrail": ["crates.io", "wordtrail", "0.1.0"],
};

export function installation(project) {
  const release = releases[project.repo.split("/")[1]];
  if (!release) return null;
  const [registry, name, version] = release;
  const npm = registry === "npm";
  const url = (npm ? "https://www.npmjs.com/package/" : "https://crates.io/crates/") + name;
  const command = npm ? "npm install --save-dev " + name + "@" + version
    : "cargo install --locked " + name + " --version " + version;
  const image = "https://img.shields.io/" + (npm ? "npm" : "crates") + "/v/" + name;
  const badge = "[![" + name + " on " + registry + "](" + image + ")](" + url + ")";
  return {registry, name, version, url, command, image, badge};
}

// CloakDB 0.8.1 has a separate binary release. Subsequent tags bundle all assets.
export function downloadTag(project) {
  if (!["trueup", "cloakdb"].includes(project.id)) return project.binaryTag;
  const {version} = installation(project);
  return project.id === "cloakdb" && version === "0.8.1" ? "binaries-0.8.1" : "v" + version;
}
