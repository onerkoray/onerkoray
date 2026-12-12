// Emit only reviewed package identifiers for the isolated installation jobs.
import assert from "node:assert/strict";
import { packages } from "./audit.mjs";

assert.equal(packages.length, 8);
assert.equal(new Set(packages.map(p => p.name)).size, packages.length);
const include = packages.map(({ name, registry, version, binary, command }) => {
  assert.match(name, /^[a-z][a-z0-9-]+$/);
  assert.match(binary, /^[a-z][a-z0-9-]+$/);
  assert.match(version, /^\d+\.\d+\.\d+$/);
  assert.ok(["crates.io", "npm"].includes(registry));
  const expected = registry === "npm"
    ? `npm install --save-dev ${name}@${version}`
    : `cargo install --locked ${name} --version ${version}`;
  assert.equal(command, expected);
  return { name, registry, version, binary };
});

console.log(JSON.stringify({ include }));
