// Checks the page counter in ../middleware.ts: it counts only real page loads
// of known pages and sends nothing but the host and the page path.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const source = readFileSync(new URL("../middleware.ts", import.meta.url), "utf8");
const load = () => import(`data:text/javascript,${encodeURIComponent(source)}#${Math.random()}`);

test("page counter", async (t) => {
  process.env.KV_REST_API_URL = "https://example.upstash.io";
  process.env.KV_REST_API_TOKEN = "token";
  const calls = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (_url, options) => {
    calls.push(JSON.parse(options.body));
    return new Response(JSON.stringify({ result: ["/", "3", "/atlas", "1"] }));
  };
  t.after(() => { globalThis.fetch = realFetch; delete process.env.KV_REST_API_URL; delete process.env.KV_REST_API_TOKEN; });
  const { default: middleware } = await load();
  const context = { waitUntil() {} };
  const open = (url, headers = { "sec-fetch-dest": "document" }, method = "GET") => {
    const before = calls.length;
    middleware(new Request(url, { method, headers }), context);
    return calls.length > before ? calls.at(-1) : null;
  };

  assert.deepEqual(open("https://agc.korayoner.dev/atlas"), ["HINCRBY", "views:agc.korayoner.dev", "/atlas", 1]);
  assert.deepEqual(open("https://gird.korayoner.dev/analysis"), ["HINCRBY", "views:gird.korayoner.dev", "/analysis", 1]);
  assert.equal(open("https://agc.korayoner.dev/atlas", {}), null, "no sec-fetch-dest");
  assert.equal(open("https://agc.korayoner.dev/atlas", { "sec-fetch-dest": "document", "sec-purpose": "prefetch" }), null);
  assert.equal(open("https://agc.korayoner.dev/analysis"), null, "not an agc page");
  assert.equal(open("https://example.com/"), null, "unknown host");
  assert.equal(open("https://agc.korayoner.dev/atlas", undefined, "HEAD"), null);

  const response = await middleware(new Request("https://agc.korayoner.dev/api/views"), context);
  assert.deepEqual((await response.json()).views, { "/": 3, "/atlas": 1 });
  assert.equal(response.headers.get("cache-control"), "no-store");

  delete process.env.KV_REST_API_URL;
  assert.equal(open("https://agc.korayoner.dev/"), null, "no database configured");
});
