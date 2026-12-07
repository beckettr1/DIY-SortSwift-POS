// Show POS proxy: a Cloudflare Worker (free plan is plenty).
// Only needed if the POS can't reach SortSwift directly (a CORS error when loading inventory).
// It forwards requests to SortSwift's API hosts only, and only from your own POS page.
//
// Setup:
// 1. dash.cloudflare.com > Workers & Pages > Create > Worker > paste this file > Deploy.
// 2. Edit ALLOWED_ORIGIN below to the address where the POS page lives, e.g. https://pos.brassandboard.com
// 3. Paste the Worker URL into the POS Settings > Proxy URL.
// The API key stays on your device; the Worker passes it through and never stores it.

const ALLOWED_ORIGIN = "https://beckettr1.github.io"; // the site part only: no repo name, no trailing slash
const ALLOWED_HOSTS = ["inventory-api.sortswift.com", "api.sortswift.com"];

function cors(origin) {
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, X-API-Key, Accept",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin",
  };
}

export default {
  async fetch(request) {
    const origin = request.headers.get("Origin") || "";
    if (origin !== ALLOWED_ORIGIN) {
      // readable error instead of a vague "Failed to fetch"
      return new Response(JSON.stringify({ message: `Forbidden origin ${origin || "(none)"}. Set ALLOWED_ORIGIN in the Worker to this.` }),
        { status: 403, headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": origin || "*", "Access-Control-Allow-Headers": "Content-Type, X-API-Key, Accept", "Access-Control-Allow-Methods": "GET, POST, OPTIONS" } });
    }
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(origin) });

    const target = new URL(request.url).searchParams.get("u");
    let url;
    try { url = new URL(target); } catch { return new Response("Bad target", { status: 400, headers: cors(origin) }); }
    if (url.protocol !== "https:" || !ALLOWED_HOSTS.includes(url.hostname)) {
      return new Response("Target not allowed", { status: 400, headers: cors(origin) });
    }

    const headers = new Headers();
    for (const h of ["X-API-Key", "Content-Type", "Accept"]) {
      const v = request.headers.get(h);
      if (v) headers.set(h, v);
    }
    const upstream = await fetch(url.toString(), {
      method: request.method,
      headers,
      body: request.method === "POST" ? await request.text() : undefined,
    });
    const out = new Response(upstream.body, upstream);
    for (const [k, v] of Object.entries(cors(origin))) out.headers.set(k, v);
    return out;
  },
};
