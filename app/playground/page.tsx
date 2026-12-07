"use client";

import { useState } from "react";
import Link from "next/link";
import { useStore, usd } from "@/lib/store";

type Msg = { role: "user" | "assistant" | "error"; content: string };
const MODELS = ["gpt-4o-mini", "gpt-4.1", "claude-sonnet", "claude-haiku", "gemini-flash"];

export default function Playground() {
  const { keys, creditsUsd, recordCall } = useStore();
  const usable = keys.filter((k) => k.status !== "revoked");
  const [keyId, setKeyId] = useState<string>("");
  const [model, setModel] = useState(MODELS[0]);
  const [prompt, setPrompt] = useState("Summarize why prepaid API credits expire unused.");
  const [chat, setChat] = useState<Msg[]>([]);
  const [last, setLast] = useState<any>(null);
  const [busy, setBusy] = useState(false);

  const key = usable.find((k) => k.id === keyId) ?? usable[0];

  async function send() {
    if (!prompt.trim()) return;
    setChat((c) => [...c, { role: "user", content: prompt }]);
    const p = prompt;
    setPrompt("");

    if (!key) return setChat((c) => [...c, { role: "error", content: "401 · No API key. Create one on the API keys page." }]);
    if (key.status === "blocked") return setChat((c) => [...c, { role: "error", content: "403 · key_blocked — anomalous traffic detected on this key." }]);
    if (creditsUsd <= 0) return setChat((c) => [...c, { role: "error", content: "402 · insufficient_credits — buy credits on the Marketplace." }]);

    setBusy(true);
    try {
      const r = await fetch("/api/v1/chat/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${key.key}` },
        body: JSON.stringify({ model, messages: [{ role: "user", content: p }] }),
      });
      const j = await r.json();
      setLast(j);
      if (!r.ok) {
        setChat((c) => [...c, { role: "error", content: `${r.status} · ${j.error?.message}` }]);
      } else {
        recordCall(key.id, j.leftoken.cost_usd);
        setChat((c) => [...c, { role: "assistant", content: j.choices[0].message.content }]);
      }
    } catch (e) {
      setChat((c) => [...c, { role: "error", content: String(e) }]);
    }
    setBusy(false);
  }

  return (
    <>
      <h1>Gateway playground</h1>
      <p className="sub">Calls this site’s mock OpenAI-compatible endpoint with your LefToken key and meters cost against purchased credits.</p>

      <div className="grid" style={{ gridTemplateColumns: "minmax(0,1.4fr) minmax(0,1fr)", alignItems: "start" }}>
        <div className="card">
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
            <select value={key?.id ?? ""} onChange={(e) => setKeyId(e.target.value)} style={{ flex: 1, minWidth: 180 }}>
              {usable.length === 0 && <option value="">— no keys —</option>}
              {usable.map((k) => (
                <option key={k.id} value={k.id}>
                  {k.label} · {k.key.slice(0, 14)}… {k.status === "blocked" ? "(blocked)" : ""}
                </option>
              ))}
            </select>
            <select value={model} onChange={(e) => setModel(e.target.value)} style={{ width: 170 }}>
              {MODELS.map((m) => <option key={m}>{m}</option>)}
            </select>
          </div>

          <div className="chat" style={{ minHeight: 220, marginBottom: 12 }}>
            {chat.length === 0 && (
              <p className="muted">
                {usable.length === 0 ? (
                  <>Start by <Link href="/market" style={{ color: "var(--teal)" }}>buying credits</Link> and <Link href="/keys" style={{ color: "var(--teal)" }}>creating a key</Link>.</>
                ) : "Send a message to hit the gateway."}
              </p>
            )}
            {chat.map((m, i) =>
              m.role === "error" ? (
                <div key={i} className="bubble a" style={{ borderColor: "#ecc9c0", color: "var(--rust)" }}>{m.content}</div>
              ) : (
                <div key={i} className={"bubble " + (m.role === "user" ? "u" : "a")}>{m.content}</div>
              )
            )}
          </div>

          <textarea rows={3} value={prompt} onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) send(); }} />
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 10 }}>
            <span className="muted">Credits: <b>${creditsUsd.toFixed(6)}</b> · ⌘/Ctrl+Enter</span>
            <button className="btn teal" onClick={send} disabled={busy}>{busy ? "Calling…" : "Send"}</button>
          </div>
        </div>

        <div className="card">
          <h2>Last response</h2>
          {last?.leftoken ? (
            <dl className="kv" style={{ marginBottom: 12 }}>
              <dt>routed to</dt><dd>{last.leftoken.provider}</dd>
              <dt>tokens</dt><dd>{last.usage.prompt_tokens} in / {last.usage.completion_tokens} out</dd>
              <dt>cost</dt><dd>${last.leftoken.cost_usd.toFixed(6)} (deducted)</dd>
              <dt>overhead</dt><dd>{last.leftoken.gateway_overhead_ms} ms (target p95 ≤ 50)</dd>
              <dt>prompt stored</dt><dd>{String(last.leftoken.prompt_stored)}</dd>
            </dl>
          ) : (
            <p className="muted">No call yet.</p>
          )}
          <pre className="code" style={{ fontSize: 11.5, maxHeight: 340 }}>{last ? JSON.stringify(last, null, 2) : "{ }"}</pre>
        </div>
      </div>
    </>
  );
}
