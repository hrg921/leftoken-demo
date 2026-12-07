"use client";

import { useState } from "react";
import Link from "next/link";
import { useStore, usd } from "@/lib/store";

export default function Keys() {
  const { keys, issueKey, setKeyStatus, creditsUsd } = useStore();
  const [label, setLabel] = useState("side-project");
  const [fresh, setFresh] = useState<string | null>(null);
  const [toast, setToast] = useState("");
  const shown = fresh ?? keys.find((k) => k.status === "active")?.key ?? "lk-live-xxxxxxxx";

  function anomaly(id: string) {
    setToast("⚠️ Anomalous traffic detected (1,200 req/min from 14 IPs) → key blocked in 4m 12s");
    setKeyStatus(id, "blocked");
    setTimeout(() => setToast(""), 3800);
  }

  return (
    <>
      <h1>API keys</h1>
      <p className="sub">One LefToken key for every purchased credit. Issue a key per club member — no more sharing personal provider keys.</p>

      <div className="grid g2">
        <div className="card">
          <h2>Issue a key</h2>
          <label className="f">Label</label>
          <input className="input" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="e.g. club-member-jiwoo" />
          <button
            className="btn teal"
            style={{ marginTop: 12 }}
            onClick={() => {
              const k = issueKey(label);
              setFresh(k.key);
            }}
          >
            Create key
          </button>
          {fresh && (
            <div style={{ marginTop: 14 }}>
              <div className="muted">Copy now — shown once (demo shows it anyway).</div>
              <pre className="code" style={{ marginTop: 6 }}>{fresh}</pre>
            </div>
          )}
          <p className="muted" style={{ marginTop: 14 }}>
            Balance available to keys: <b>{usd(+creditsUsd.toFixed(4))}</b>{" "}
            {creditsUsd === 0 && (
              <>
                — <Link href="/market" style={{ color: "var(--teal)", fontWeight: 600 }}>buy credits first</Link>
              </>
            )}
          </p>
        </div>

        <div className="card">
          <h2>Integration = 2 lines</h2>
          <pre className="code">
            <span className="cm"># Python · openai SDK{"\n"}</span>
            from openai import OpenAI{"\n\n"}
            client = OpenAI({"\n"}
            <span className="del">{"    "}api_key="sk-proj-…",{"\n"}</span>
            <span className="add">{"    "}base_url="https://api.leftoken.dev/v1",{"\n"}</span>
            <span className="add">{"    "}api_key="{shown.slice(0, 20)}…",{"\n"}</span>
            ){"\n\n"}
            client.chat.completions.create({"\n"}
            {"    "}model="gpt-4o-mini",{"\n"}
            {"    "}messages=[{"{"}"role": "user", "content": "hi"{"}"}],{"\n"}
            )
          </pre>
          <p className="muted" style={{ marginTop: 10 }}>
            In this demo the mock gateway lives at <code>/api/v1/chat/completions</code> on this site. Try it in <Link href="/playground" style={{ color: "var(--teal)", fontWeight: 600 }}>Gateway</Link>.
          </p>
        </div>
      </div>

      <div className="card" style={{ marginTop: 16, padding: 0, overflowX: "auto" }}>
        <table>
          <thead>
            <tr><th>Label</th><th>Key</th><th>Created</th><th className="num">Calls</th><th>Status</th><th></th></tr>
          </thead>
          <tbody>
            {keys.length === 0 && (
              <tr><td colSpan={6} className="muted">No keys yet.</td></tr>
            )}
            {keys.map((k) => (
              <tr key={k.id}>
                <td>{k.label}</td>
                <td className="mono">{k.key.slice(0, 14)}…{k.key.slice(-4)}</td>
                <td className="muted">{k.createdAt}</td>
                <td className="num">{k.calls}</td>
                <td>
                  <span className={"pill " + (k.status === "active" ? "ok" : k.status === "blocked" ? "bad" : "mute")}>{k.status}</span>
                </td>
                <td style={{ whiteSpace: "nowrap" }}>
                  {k.status === "active" && (
                    <>
                      <button className="btn sm ghost" onClick={() => anomaly(k.id)}>Simulate abuse</button>{" "}
                      <button className="btn sm danger" onClick={() => setKeyStatus(k.id, "revoked")}>Revoke</button>
                    </>
                  )}
                  {k.status === "blocked" && (
                    <button className="btn sm ghost" onClick={() => setKeyStatus(k.id, "active")}>Unblock</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="muted" style={{ marginTop: 10 }}>Only the affected key is blocked — other members’ keys keep working.</p>
      {toast && <div className="toast err">{toast}</div>}
    </>
  );
}
