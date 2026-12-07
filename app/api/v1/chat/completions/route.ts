import { NextRequest, NextResponse } from "next/server";

/**
 * MOCK OpenAI-compatible gateway.
 * Real version: authenticate LefToken key -> pick escrowed seller credit pool ->
 * forward to provider partner API -> meter tokens into the ledger.
 * Here we validate the request shape and return a canned completion.
 */

const PRICES: Record<string, { provider: string; inPer1M: number; outPer1M: number }> = {
  "gpt-4o-mini": { provider: "OpenAI", inPer1M: 0.15, outPer1M: 0.6 },
  "gpt-4.1": { provider: "OpenAI", inPer1M: 2, outPer1M: 8 },
  "claude-sonnet": { provider: "Anthropic", inPer1M: 3, outPer1M: 15 },
  "claude-haiku": { provider: "Anthropic", inPer1M: 0.8, outPer1M: 4 },
  "gemini-flash": { provider: "Google", inPer1M: 0.1, outPer1M: 0.4 },
};

const err = (status: number, message: string, type: string) =>
  NextResponse.json({ error: { message, type } }, { status });

export async function POST(req: NextRequest) {
  const t0 = Date.now();
  const auth = req.headers.get("authorization") || "";
  const key = auth.replace(/^Bearer\s+/i, "");
  if (!key.startsWith("lk-live-")) {
    return err(401, "Invalid LefToken API key. Expected 'Authorization: Bearer lk-live-…'.", "invalid_api_key");
  }

  let body: { model?: string; messages?: { role: string; content: string }[] };
  try {
    body = await req.json();
  } catch {
    return err(400, "Body must be JSON.", "invalid_request_error");
  }
  const model = body.model || "gpt-4o-mini";
  const price = PRICES[model];
  if (!price) return err(404, `Model '${model}' not available via LefToken.`, "model_not_found");
  if (!Array.isArray(body.messages) || body.messages.length === 0) {
    return err(400, "'messages' must be a non-empty array.", "invalid_request_error");
  }

  const last = body.messages[body.messages.length - 1]?.content ?? "";
  const promptTokens = Math.max(8, Math.ceil(body.messages.map((m) => m.content).join(" ").length / 4));
  const reply =
    `[mock ${model} via LefToken gateway]\n` +
    `You said: "${String(last).slice(0, 120)}"\n\n` +
    `In production this request would be routed to ${price.provider} using an escrowed seller credit pool. ` +
    `Your prompt is not stored — logs keep only key, model and token counts.`;
  const completionTokens = Math.ceil(reply.length / 4);
  const costUsd = (promptTokens * price.inPer1M + completionTokens * price.outPer1M) / 1_000_000;

  // simulate small gateway overhead (target p95 ≤ 50ms)
  const overhead = 12 + Math.floor(Math.random() * 30);
  await new Promise((r) => setTimeout(r, overhead));

  const res = NextResponse.json({
    id: "chatcmpl-lt" + Math.random().toString(36).slice(2, 12),
    object: "chat.completion",
    created: Math.floor(Date.now() / 1000),
    model,
    choices: [{ index: 0, message: { role: "assistant", content: reply }, finish_reason: "stop" }],
    usage: { prompt_tokens: promptTokens, completion_tokens: completionTokens, total_tokens: promptTokens + completionTokens },
    leftoken: { provider: price.provider, cost_usd: +costUsd.toFixed(8), gateway_overhead_ms: Date.now() - t0, prompt_stored: false },
  });
  res.headers.set("x-leftoken-overhead-ms", String(Date.now() - t0));
  return res;
}

export async function GET() {
  return NextResponse.json({ object: "list", data: Object.entries(PRICES).map(([id, p]) => ({ id, object: "model", owned_by: p.provider })) });
}
