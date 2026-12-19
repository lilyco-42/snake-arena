// Unified preview server for the Snake Arena implementations.
// Serves each implementation's built dist/ under /<id>/ and lists them at /.
import { readdirSync, existsSync, statSync } from "node:fs";
import { join, normalize } from "node:path";

const ROOT = process.env.SNAKE_ROOT ?? join(import.meta.dir, "..");
const PORT = Number(process.env.PORT ?? 8098);

// id -> dist directory (relative to ROOT). Add a row after an implementation builds.
const ENTRIES: Record<string, string> = {
  a01: "work/a01/src/web/dist",
  c01: "work/c01/web/dist",
  c02: "work/c02/web/dist",
  cp01: "work/cp01/src/web/dist",
  d01: "work/d01/src/web/dist",
  l01c: "work/l01c/web/pkg_web",
  o01: "work/o01/dist/web",
  o02: "work/o02/web/dist",
  p01: "work/p01/web/dist",
  x01: "work/x01/web/dist",
  x02: "work/x02/dist",
  z01: "work/z01/src/web/dist",
  h01: "work/h01/src/web/dist",
  omp01: "work/omp01/web/dist",
};

const TITLES: Record<string, string> = {
  a01: "A01 · agy (Antigravity CLI)",
  c01: "C01 · Claude Code",
  c02: "C02 · Claude Code",
  cp01: "CP01 · Copilot",
  d01: "D01 · dsh",
  l01c: "L01c · lyco",
  o01: "O01 · opencode",
  o02: "O02 · opencode",
  p01: "P01 · pi",
  x01: "X01 · Codex (超时)",
  x02: "X02 · Codex",
  z01: "Z01 · zerostack",
  h01: "H01 · hermes",
  omp01: "OMP01 · pi + oh-my-pi",
};

function entryFile(id: string): string {
  for (const name of ["index.html", "ui.html"]) {
    if (existsSync(join(ROOT, ENTRIES[id], name))) return name;
  }
  return "index.html";
}

function live(): string[] {
  return Object.keys(ENTRIES).filter((id) => existsSync(join(ROOT, ENTRIES[id], entryFile(id))));
}

function page(): string {
  const ids = live();
  const rows = ids
    .map((id) => `<li><a href="/${id}/">${TITLES[id] ?? id}</a> <span class="id">${ENTRIES[id]}</span></li>`)
    .join("\n");
  return `<!doctype html><html lang="zh"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Snake Arena 预览</title>
<style>
:root{color-scheme:dark}
body{font:16px/1.6 system-ui,sans-serif;background:#0c0c0f;color:#e8e8ea;max-width:860px;margin:0 auto;padding:32px 16px}
h1{font-size:24px;margin:0 0 4px}
p{color:#9a9aa3;margin:0 0 24px}
ul{list-style:none;padding:0;display:grid;gap:10px}
li{display:flex;justify-content:space-between;align-items:baseline;gap:12px;background:#15151a;border:1px solid #26262e;border-radius:12px;padding:14px 16px}
a{color:#5eead4;text-decoration:none;font-weight:600}
a:hover{text-decoration:underline}
.id{color:#6b6b76;font-size:12px;font-family:ui-monospace,monospace;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
</style></head><body>
<h1>Snake Arena 预览</h1>
<p>同一模型 deepseek-v4.1-flash 在不同 agent 工具下的贪吃蛇实现（${ids.length} 个）。点击逐个试玩打分。</p>
<ul>
${rows}
</ul>
</body></html>`;
}

function resolveFile(id: string, rest: string): string | null {
  const base = join(ROOT, ENTRIES[id]);
  const candidate = normalize(join(base, rest));
  if (!candidate.startsWith(normalize(base))) return null; // path traversal guard
  if (existsSync(candidate) && statSync(candidate).isFile()) return candidate;
  // SPA fallback
  const index = join(base, entryFile(id));
  return existsSync(index) ? index : null;
}

Bun.serve({
  port: PORT,
  hostname: "127.0.0.1",
  fetch(req) {
    const url = new URL(req.url);
    const [id, ...rest] = url.pathname.split("/").filter(Boolean);
    if (!id) return new Response(page(), { headers: { "content-type": "text/html; charset=utf-8" } });
    if (!(id in ENTRIES)) return new Response("not found", { status: 404 });
    const file = resolveFile(id, rest.join("/") || entryFile(id));
    if (!file) return new Response("not found", { status: 404 });
    return new Response(Bun.file(file));
  },
});

console.log(`Snake Arena preview on http://127.0.0.1:${PORT} (${live().length} implementations)`);
console.log(readdirSync(join(ROOT, "work")).length, "work dirs present");
