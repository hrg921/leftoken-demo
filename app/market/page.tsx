"use client";

import { useState } from "react";
import Link from "next/link";
import { useStore, quote, krw, usd, Listing, Provider } from "@/lib/store";

type Phase = "review" | "processing" | "done" | "error";
const STEPS = ["Verify escrow lock", "Authorize payment (PG payout agency)", "Write ledger entry (idempotent)", "Release credits to buyer"];

export default function Market() {
  const { listings, buy } = useStore();
  const [filter, setFilter] = useState<"All" | Provider>("All");
  const [sel, setSel] = useState<Listing | null>(null);
  const [phase, setPhase] = useState<Phase>("review");
  const [stepIdx, setStepIdx] = useState(0);
  const [idemKey, setIdemKey] = useState("");
  const [msg, setMsg] = useState<{ text: string; err?: boolean } | null>(null);

  const rows = listings.filter((l) => filter === "All" || l.provider === filter);

  function open(l: Listing) {
    setSel(l);
    setPhase("review");
    setStepIdx(0);
    setIdemKey("idem_" + Math.random().toString(36).slice(2, 10));
  }

  async function confirmBuy() {
    if (!sel) return;
    setPhase("processing");
    for (let i = 0; i < STEPS.length; i++) {
      setStepIdx(i);
      await new Promise((r) => setTimeout(r, 550));
      if (i === 2) {
        const res = buy(sel.id, idemKey);
        if (!res.ok) {
          setPhase("error");
          setMsg({ text: `${res.code} · ${res.error}`, err: true });
          return;
        }
      }
    }
    setStepIdx(STEPS.length);
    setPhase("done");
  }

  function replay() {
    if (!sel) return;
    const res = buy(sel.id, idemKey);
    setMsg(res.ok ? { text: "Unexpected success" } : { text: `${res.code} · ${res.error}`, err: true });
    setTimeout(() => setMsg(null), 4200);
  }

  const q = sel ? quote(sel.priceKrw, sel.faceUsd) : null;

  return (
    <>
      <h1>Marketplace</h1>
      <p className="sub">Every listing is already locked in escrow — what you see is what can actually be delivered.</p>

      <div style={{ display: "flex", gap: 8, marginBottom: 14, flexWrap: "wrap" }}>
        {(["All", "OpenAI", "Anthropic", "Google"] as const).map((p) => (
          <button key={p} className={"btn sm " + (filter === p ? "" : "ghost")} onClick={() => setFilter(p)}>
            {p}
          </button>
        ))}
      </div>

      <div className="card" style={{ padding: 0, overflowX: "auto" }}>
        <table>
          <thead>
            <tr>
              <th>Provider</th>
              <th>Seller</th>
              <th className="num">Credit</th>
              <th className="num">List value</th>
              <th className="num">Price</th>
              <th className="num">You save</th>
              <th>Expires</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((l) => {
              const qq = quote(l.priceKrw, l.faceUsd);
              return (
                <tr key={l.id} style={{ opacity: l.status === "sold" ? 0.45 : 1 }}>
                  <td><span className={"pill " + l.provider}>{l.provider}</span></td>
                  <td>
                    {l.seller} {l.mine && <span className="pill mute">mine</span>}
                    <div className="muted mono" style={{ fontSize: 11 }}>{l.id} · 🔒 escrowed</div>
                  </td>
                  <td className="num"><b>{usd(l.faceUsd)}</b></td>
                  <td className="num muted">{krw(qq.listKrw)}</td>
                  <td className="num">{krw(l.priceKrw)}</td>
                  <td className="num disc">{qq.buyerSavingPct}%</td>
                  <td>
                    <span className={"pill " + (l.expiresInDays <= 14 ? "warn" : "mute")}>D-{l.expiresInDays}</span>
                  </td>
                  <td>
                    {l.status === "sold" ? (
                      <span className="pill mute">sold</span>
                    ) : l.mine ? (
                      <span className="muted">—</span>
                    ) : (
                      <button className="btn sm teal" onClick={() => open(l)}>Buy</button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="muted" style={{ marginTop: 10 }}>List value uses a fixed demo FX of ₩1,400/$. Savings include the 5% buyer fee.</p>

      {sel && q && (
        <div className="modal-bg" onClick={() => phase !== "processing" && setSel(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>
              {phase === "done" ? "Trade settled ✓" : "Checkout"} · <span className={"pill " + sel.provider}>{sel.provider}</span> {usd(sel.faceUsd)}
            </h2>

            <div className="row"><span className="muted">List value</span><span className="muted">{krw(q.listKrw)}</span></div>
            <div className="row"><span>Trade price</span><span>{krw(sel.priceKrw)}</span></div>
            <div className="row"><span>Buyer fee (5%)</span><span>{krw(q.buyerFee)}</span></div>
            <div className="row total"><span>You pay</span><span>{krw(q.buyerPays)}</span></div>
            <div className="row"><span className="muted">Seller receives (after 5%)</span><span className="muted">{krw(q.sellerGets)}</span></div>
            <div className="row"><span className="muted">Your saving vs list</span><span className="disc">{q.buyerSavingPct}%</span></div>

            <div className="kv" style={{ marginTop: 12 }}>
              <dt>Idempotency-Key</dt><dd>{idemKey}</dd>
            </div>

            {phase !== "review" && (
              <div className="steps">
                {STEPS.map((s, i) => (
                  <div key={s} className={"step " + (i < stepIdx || phase === "done" ? "done" : i === stepIdx && phase === "processing" ? "doing" : "")}>
                    <div className="dot">{i < stepIdx || phase === "done" ? "✓" : ""}</div>
                    {s}
                  </div>
                ))}
              </div>
            )}

            <div style={{ display: "flex", gap: 8, marginTop: 18, flexWrap: "wrap" }}>
              {phase === "review" && (
                <>
                  <button className="btn teal" onClick={confirmBuy}>Pay {krw(q.buyerPays)}</button>
                  <button className="btn ghost" onClick={() => setSel(null)}>Cancel</button>
                </>
              )}
              {phase === "done" && (
                <>
                  <Link href="/keys" className="btn green">Use credits via API key →</Link>
                  <button className="btn danger" onClick={replay} title="Simulates a network retry / double click">
                    Replay same request
                  </button>
                  <button className="btn ghost" onClick={() => setSel(null)}>Close</button>
                </>
              )}
              {phase === "error" && <button className="btn ghost" onClick={() => setSel(null)}>Close</button>}
            </div>
            {phase === "done" && (
              <p className="muted" style={{ marginTop: 10 }}>
                Try “Replay same request” — the ledger rejects the duplicate, so the same credit can’t be sold twice.
              </p>
            )}
          </div>
        </div>
      )}
      {msg && <div className={"toast " + (msg.err ? "err" : "")}>{msg.text}</div>}
    </>
  );
}
