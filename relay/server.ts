// Minimal authenticated relay for OpenCode Go (zen/go), for local agents.
// Forwards /v1/* to https://opencode.ai/zen/go/v1, injecting the session header
// the upstream requires. Clients authenticate with RELAY_TOKEN.
import { callUpstream, toGemini, listModels, sse, toOpenAI } from "./google-compat.ts";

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

    // Google-native (Gemini v1beta) compatibility: translate to OpenAI chat completions.
    if (url.pathname.startsWith("/v1beta/")) {
      const json = (obj: unknown, status = 200) =>
        new Response(JSON.stringify(obj), { status, headers: { ...cors, "content-type": "application/json" } });
      if (req.method === "GET" && /\/v1beta\/models\/?$/.test(url.pathname)) {
        return json(await listModels(UPSTREAM_KEY, SESSION));
      }
      const m = url.pathname.match(/\/v1beta\/models\/([^:/]+):(generateContent|streamGenerateContent)$/);
      if (req.method === "POST" && m) {
        const raw = await req.text();
        if (process.env.LOG_V1BETA) await Bun.write(`${process.env.LOG_V1BETA}/${Date.now()}-${m[2]}.json`, raw);
        let gemReq: any;
        try {
          gemReq = JSON.parse(raw);
        } catch {
          return json({ error: { code: 400, message: "invalid JSON body", status: "INVALID_ARGUMENT" } }, 400);
        }
        const body = toOpenAI(gemReq);
        const { status, json: upstream } = await callUpstream(UPSTREAM_KEY, SESSION, body);
        if (status >= 400) return json(upstream, status);
        const gem = toGemini(upstream);
        if (m[2] === "streamGenerateContent" && url.searchParams.get("alt") === "sse") {
          const part = gem.candidates[0].content.parts;
          const stream = [
            sse({ candidates: [{ content: { role: "model", parts: [] }, index: 0 }] }),
            sse({ candidates: [{ content: { role: "model", parts: part }, finishReason: "STOP", index: 0 }], usageMetadata: gem.usageMetadata }),
          ].join("");
          return new Response(stream, { headers: { ...cors, "content-type": "text/event-stream" } });
        }
        return json(gem);
      }
      if (req.method === "POST" && /:countTokens$/.test(url.pathname)) {
        const gemReq = (await req.json()) as any;
        const text = JSON.stringify(gemReq?.contents ?? "");
        return json({ totalTokens: Math.ceil(text.length / 4) });
      }
      return json({ error: { code: 404, message: `unsupported endpoint ${url.pathname}`, status: "NOT_FOUND" } }, 404);
    }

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
