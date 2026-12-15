// Page view counter. It keeps one number per page and nothing else: no IP
// address, cookie, browser ID, user agent, referrer or location is read into
// storage or logged. Counts go to the Upstash Redis database connected through
// Vercel (KV_REST_API_URL, KV_REST_API_TOKEN) as one hash per host,
// views:<host> -> { <path>: <count> }. GET /api/views shows this host's totals.

const PAGES = {
  "oss.korayoner.dev": ["/"],
  "research.korayoner.dev": ["/"],
  "agc.korayoner.dev": ["/", "/atlas", "/tariffs"],
  "gird.korayoner.dev": ["/", "/analysis"],
};

export const config = { matcher: ["/", "/atlas", "/tariffs", "/analysis", "/api/views"] };

const redis = (command) =>
  fetch(process.env.KV_REST_API_URL, {
    method: "POST",
    headers: { authorization: `Bearer ${process.env.KV_REST_API_TOKEN}`, "content-type": "application/json" },
    body: JSON.stringify(command),
  });

export default function middleware(request, context) {
  if (!process.env.KV_REST_API_URL || !process.env.KV_REST_API_TOKEN) return;
  const url = new URL(request.url);
  const host = url.hostname;
  const pages = PAGES[host];
  if (!pages) return;
  if (url.pathname === "/api/views") return views(host);
  // Count real page loads only: a browser navigation, not a prefetch, a bot's
  // plain fetch or a HEAD request.
  if (request.method !== "GET") return;
  if (request.headers.get("sec-fetch-dest") !== "document") return;
  if (/prefetch|prerender/i.test(`${request.headers.get("sec-purpose") || ""} ${request.headers.get("purpose") || ""}`)) return;
  if (!pages.includes(url.pathname)) return;
  context?.waitUntil?.(redis(["HINCRBY", `views:${host}`, url.pathname, 1]).catch(() => {}));
}

async function views(host) {
  let counts = {};
  try {
    const { result } = await (await redis(["HGETALL", `views:${host}`])).json();
    for (let i = 0; i + 1 < (result || []).length; i += 2) counts[result[i]] = Number(result[i + 1]);
  } catch {
    return Response.json({ error: "Counts are unavailable" }, { status: 503, headers: { "cache-control": "no-store" } });
  }
  return Response.json({ host, views: counts, note: "Page loads per page. No personal data is stored." }, { headers: { "cache-control": "no-store" } });
}
