"use client";

import Link from "next/link";
import { useStore, quote, krw } from "@/lib/store";

export default function Home() {
  const { listings, reset } = useStore();
  const q = quote(20000, 25000 / 1400);
  const open = listings.filter((l) => l.status === "escrowed").length;

  return (
    <>
      <section className="hero">
        <h1>
          Leftover AI credits, <span className="accent">traded safely.</span>
        </h1>
        <p>
          Sellers lock expiring OpenAI / Anthropic / Google credits into escrow. Buyers get below-list API access through one
          LefToken key — no seller credentials or accounts ever change hands.
        </p>
        <div style={{ display: "flex", gap: 10, marginTop: 22, flexWrap: "wrap", position: "relative", zIndex: 1 }}>
          <Link href="/market" className="btn green">Browse {open} listings →</Link>
          <Link href="/sell" className="btn ghost">Sell my credits</Link>
        </div>
      </section>

      <h2>How the demo flows</h2>
      <div className="flow" style={{ marginBottom: 28 }}>
        {[
          ["01", "Connect & lock", "Seller links a provider account via partner API; credits move into escrow before listing.", "/sell"],
          ["02", "Match & settle", "Buyer pays via licensed PG payout agency. Idempotent double-entry ledger blocks double sales.", "/market"],
          ["03", "One key", "Buyer issues a LefToken key. Swap base URL + API key — two lines of code.", "/keys"],
          ["04", "Call models", "OpenAI-compatible gateway routes the call and meters usage against purchased credits.", "/playground"],
        ].map(([n, t, d, h]) => (
          <Link href={h} key={n} className="card">
            <div className="n">{n}</div>
            <h3>{t}</h3>
            <div className="muted">{d}</div>
          </Link>
        ))}
      </div>

      <div className="grid g2">
        <div className="card">
          <h2>Unit economics (deck example)</h2>
          <div className="row"><span>List price of credit</span><span>{krw(25000)}</span></div>
          <div className="row"><span>Trade price</span><span>{krw(20000)}</span></div>
          <div className="row"><span>Buyer pays (+5% fee)</span><span>{krw(q.buyerPays)}</span></div>
          <div className="row"><span>Seller receives (−5% fee)</span><span>{krw(q.sellerGets)}</span></div>
          <div className="row"><span>Platform fee</span><span>{krw(q.platformFee)}</span></div>
          <div className="row"><span>Variable cost</span><span>−{krw(1200)}</span></div>
          <div className="row total"><span>Contribution / trade</span><span className="disc">{krw(800)}</span></div>
          <p className="muted" style={{ marginTop: 10 }}>Buyer saves 16% vs list; seller recovers value that would have expired.</p>
        </div>
        <div className="card">
          <h2>What is real vs. mocked</h2>
          <table>
            <tbody>
              <tr><td>Marketplace, escrow states, checkout math</td><td><span className="pill ok">simulated</span></td></tr>
              <tr><td>Idempotency + double-entry ledger</td><td><span className="pill ok">simulated</span></td></tr>
              <tr><td>OpenAI-compatible endpoint <code>/api/v1/chat/completions</code></td><td><span className="pill ok">live mock</span></td></tr>
              <tr><td>Provider partner API, PG payments</td><td><span className="pill mute">not built</span></td></tr>
              <tr><td>Real model inference</td><td><span className="pill mute">canned reply</span></td></tr>
            </tbody>
          </table>
          <button className="btn ghost sm" style={{ marginTop: 14 }} onClick={() => confirm("Reset all demo data?") && reset()}>
            Reset demo data
          </button>
        </div>
      </div>
    </>
  );
}
