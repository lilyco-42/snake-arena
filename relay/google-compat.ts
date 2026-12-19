// Google-native (Gemini v1beta) compatibility layer for the opencode-go relay.
// Translates agy's /v1beta/models/...:generateContent|streamGenerateContent calls
// into OpenAI-compatible /v1/chat/completions requests against zen/go.
const UPSTREAM = "https://opencode.ai/zen/go";
const TARGET_MODEL = "deepseek-v4.1-flash";

type Part = { text?: string; functionCall?: { name: string; args?: unknown }; functionResponse?: { name: string; response?: unknown } };
type Content = { role?: string; parts?: Part[] };
type GeminiReq = {
  contents?: Content[];
  systemInstruction?: { parts?: Part[] };
  tools?: { functionDeclarations?: { name: string; description?: string; parameters?: unknown }[] }[];
  generationConfig?: { maxOutputTokens?: number; temperature?: number };
};

type Msg = { role: string; content?: string | null; tool_calls?: { id: string; type: "function"; function: { name: string; arguments: string } }[]; tool_call_id?: string };

export function toOpenAI(req: GeminiReq) {
  const messages: Msg[] = [];
  const sys = (req.systemInstruction?.parts ?? []).map((p) => p.text ?? "").join("");
  if (sys) messages.push({ role: "system", content: sys });
  const names: string[] = [];
  for (const c of req.contents ?? []) {
    for (const p of c.parts ?? []) {
      if (p.text !== undefined) messages.push({ role: c.role === "model" ? "assistant" : "user", content: p.text });
      else if (p.functionCall) {
        names.push(p.functionCall.name);
        messages.push({
          role: "assistant",
          content: null,
          tool_calls: [{ id: `call_${names.length}`, type: "function", function: { name: p.functionCall.name, arguments: JSON.stringify(p.functionCall.args ?? {}) } }],
        });
      } else if (p.functionResponse) {
        const idx = names.lastIndexOf(p.functionResponse.name);
        messages.push({ role: "tool", tool_call_id: `call_${idx + 1}`, content: JSON.stringify(p.functionResponse.response ?? {}) });
      }
    }
  }
  const tools = (req.tools ?? []).flatMap((t) => t.functionDeclarations ?? []).map((f) => ({
    type: "function" as const,
    function: { name: f.name, description: f.description ?? "", parameters: f.parameters ?? { type: "object", properties: {} } },
  }));
  const body: Record<string, unknown> = { model: TARGET_MODEL, messages, stream: false };
  if (tools.length) body.tools = tools;
  if (req.generationConfig?.maxOutputTokens) body.max_tokens = req.generationConfig.maxOutputTokens;
  if (req.generationConfig?.temperature !== undefined) body.temperature = req.generationConfig.temperature;
  return body;
}

export async function callUpstream(key: string, session: string, body: unknown) {
  const res = await fetch(`${UPSTREAM}/v1/chat/completions`, {
    method: "POST",
    headers: { authorization: `Bearer ${key}`, "x-opencode-session": session, "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  return { status: res.status, json: (await res.json()) as any };
}

export function toGemini(json: any) {
  const msg = json?.choices?.[0]?.message ?? {};
  const parts: Part[] = [];
  if (msg.content) parts.push({ text: msg.content });
  for (const tc of msg.tool_calls ?? []) {
    let args: unknown = {};
    try {
      args = JSON.parse(tc.function?.arguments ?? "{}");
    } catch {
      args = {};
    }
    parts.push({ functionCall: { name: tc.function?.name ?? "tool", args } });
  }
  const u = json?.usage ?? {};
  return {
    candidates: [{ content: { role: "model", parts }, finishReason: msg.tool_calls?.length ? "STOP" : "STOP", index: 0 }],
    usageMetadata: { promptTokenCount: u.prompt_tokens ?? 0, candidatesTokenCount: u.completion_tokens ?? 0, totalTokenCount: u.total_tokens ?? 0 },
    modelVersion: json?.model ?? TARGET_MODEL,
  };
}

export async function listModels(key: string, session: string) {
  const res = await fetch(`${UPSTREAM}/v1/models`, { headers: { authorization: `Bearer ${key}`, "x-opencode-session": session } });
  const json = (await res.json()) as any;
  const ids: string[] = (json?.data ?? []).map((m: any) => m.id);
  return {
    models: ids.map((id) => ({
      name: `models/${id}`,
      displayName: id,
      description: id,
      supportedGenerationMethods: ["generateContent", "streamGenerateContent", "countTokens"],
    })),
  };
}

export function sse(obj: unknown): string {
  return `data: ${JSON.stringify(obj)}\n\n`;
}
