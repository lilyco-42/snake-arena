// Minimal authenticated relay for OpenCode Go (zen/go), for local agents.
// Forwards /v1/* to https://opencode.ai/zen/go/v1, injecting the session header
// the upstream requires. Clients authenticate with RELAY_TOKEN.
const UPSTREAM = "https://opencode.ai/zen/go";
const TOKEN = process.env.RELAY_TOKEN ?? "";
const UPSTREAM_KEY = process.env.OC_KEY ?? TOKEN;
const PORT = Number(process.env.PORT ?? 8099);
const SESSION = process.env.OC_SESSION ?? "relay-local";
const ENTRY_TOKEN = process.env.ENTRY_TOKEN ?? "";

if (!TOKEN) {
  console.error("RELAY_TOKEN is required");
  process.exit(1);
}

const cors = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "authorization, content-type, anthropic-version, x-api-key, x-opencode-session",
  "access-control-allow-methods": "GET, POST, OPTIONS",
};

function authorized(req: Request): boolean {
  const h = req.headers.get("authorization") ?? "";
  const bearer = h.startsWith("Bearer ") ? h.slice(7) : "";
  const apiKey = req.headers.get("x-api-key") ?? "";
  const entry = ENTRY_TOKEN !== "" && req.headers.get("x-relay-token") === ENTRY_TOKEN;
  return bearer === TOKEN || apiKey === TOKEN || entry || (ENTRY_TOKEN !== "" && bearer === ENTRY_TOKEN);
}

Bun.serve({
  port: PORT,
  hostname: "127.0.0.1",
  async fetch(req) {
    const url = new URL(req.url);
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (url.pathname === "/healthz") return new Response("ok", { headers: cors });
    if (process.env.LOG_REQ) console.log(req.method, req.url, req.headers.get("authorization")?.slice(0,20), req.headers.get("x-relay-token")?.slice(0,8), req.headers.get("x-api-key")?.slice(0,12));
    if (!authorized(req)) return new Response(JSON.stringify({ error: "unauthorized" }), { status: 401, headers: { ...cors, "content-type": "application/json" } });
    if (!url.pathname.startsWith("/v1/")) return new Response(JSON.stringify({ error: "not found" }), { status: 404, headers: { ...cors, "content-type": "application/json" } });

    const headers = new Headers();
    for (const k of ["content-type", "accept", "anthropic-version", "anthropic-beta"]) {
      const v = req.headers.get(k);
      if (v) headers.set(k, v);
    }
    headers.set("authorization", `Bearer ${UPSTREAM_KEY}`);
    headers.set("x-opencode-session", SESSION);

    const body = req.method === "GET" || req.method === "HEAD" ? undefined : await req.arrayBuffer();
    const upstream = await fetch(UPSTREAM + url.pathname + url.search, { method: req.method, headers, body });
    const out = new Headers(cors);
    const ct = upstream.headers.get("content-type");
    if (ct) out.set("content-type", ct);
    return new Response(upstream.body, { status: upstream.status, headers: out });
  },
});

console.log(`opencode-go relay listening on 127.0.0.1:${PORT}`);
