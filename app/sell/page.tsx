"use client";

import { useState } from "react";
import { useStore, quote, krw, usd, USD_KRW, Provider } from "@/lib/store";

export default function Sell() {
  const { connected, connect, disconnect, lockAndList, listings, sellerPayoutKrw } = useStore();
  const [connecting, setConnecting] = useState<Provider | null>(null);
  const [amount, setAmount] = useState(50);
  const [discount, setDiscount] = useState(20);
  const [toast, setToast] = useState("");

  const price = Math.round((amount * USD_KRW * (1 - discount / 100)) / 100) * 100;
  const q = quote(price, amount);
  const mine = listings.filter((l) => l.mine);

  async function doConnect(p: Provider) {
    setConnecting(p);
    await new Promise((r) => setTimeout(r, 1100));
    connect(p);
    setConnecting(null);
  }

  function list() {
    if (!connected || amount <= 0 || amount > connected.balanceUsd) return;
    lockAndList(amount, price);
    setToast(`🔒 ${usd(amount)} locked in escrow and listed at ${krw(price)}`);
    setTimeout(() => setToast(""), 3000);
  }

  return (
    <>
      <h1>Sell expiring credits</h1>
      <p className="sub">Connect through the provider partner API. Credits are locked in escrow first — your keys and account never leave you.</p>

      <div className="grid g2">
        <div className="card">
          <h2>1 · Connect provider account</h2>
          {!connected ? (
            <>
              <p className="muted">OAuth-style consent via the provider’s partner API (mocked). LefToken only reads balance and requests a credit lock.</p>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {(["OpenAI", "Anthropic", "Google"] as Provider[]).map((p) => (
                  <button key={p} className="btn ghost" disabled={!!connecting} onClick={() => doConnect(p)}>
                    {connecting === p ? "Connecting…" : `Connect ${p}`}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
                <span className={"pill " + connected.provider}>{connected.provider}</span>
                <span className="pill ok">connected · KYC verified</span>
              </div>
              <div className="grid g3">
                <div>
                  <div className="muted">Available balance</div>
                  <div className="stat">{usd(connected.balanceUsd)}</div>
                </div>
                <div>
                  <div className="muted">Expires in</div>
                  <div className="stat" style={{ color: "var(--rust)" }}>{connected.expiresInDays}d</div>
                </div>
                <div>
                  <div className="muted">Locked in escrow</div>
                  <div className="stat">{usd(connected.lockedUsd)}</div>
                </div>
              </div>
              <p className="muted">
                Without LefToken this balance would expire worthless — like the forum case of $1,600 topped up and $0.28 used.
              </p>
              <button className="btn ghost sm" onClick={disconnect}>Disconnect</button>
            </>
          )}
        </div>

        <div className="card" style={{ opacity: connected ? 1 : 0.5, pointerEvents: connected ? "auto" : "none" }}>
          <h2>2 · Lock & list</h2>
          <label className="f">Credit amount (USD, $1 units)</label>
          <input className="input" type="number" min={1} step={1} value={amount} onChange={(e) => setAmount(Math.max(0, Math.floor(+e.target.value)))} />
          <label className="f">Discount vs list: {discount}%</label>
          <input type="range" min={5} max={50} value={discount} onChange={(e) => setDiscount(+e.target.value)} style={{ width: "100%" }} />
          <div style={{ marginTop: 12 }}>
            <div className="row"><span className="muted">List value</span><span className="muted">{krw(q.listKrw)}</span></div>
            <div className="row"><span>Asking price</span><span>{krw(price)}</span></div>
            <div className="row"><span>Seller fee (5%)</span><span>−{krw(q.sellerFee)}</span></div>
            <div className="row total"><span>You receive on sale</span><span className="disc">{krw(q.sellerGets)}</span></div>
          </div>
          <button className="btn teal" style={{ marginTop: 14, width: "100%" }} disabled={!connected || amount <= 0 || (connected && amount > connected.balanceUsd)} onClick={list}>
            Lock {usd(amount)} in escrow & list
          </button>
        </div>
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <h2>My listings · payouts {krw(sellerPayoutKrw)}</h2>
        {mine.length === 0 ? (
          <p className="muted">No listings yet.</p>
        ) : (
          <table>
            <thead><tr><th>ID</th><th>Provider</th><th className="num">Credit</th><th className="num">Price</th><th>Status</th></tr></thead>
            <tbody>
              {mine.map((l) => (
                <tr key={l.id}>
                  <td className="mono">{l.id}</td>
                  <td><span className={"pill " + l.provider}>{l.provider}</span></td>
                  <td className="num">{usd(l.faceUsd)}</td>
                  <td className="num">{krw(l.priceKrw)}</td>
                  <td><span className={"pill " + (l.status === "sold" ? "ok" : "mute")}>{l.status === "sold" ? "sold · payout queued" : "🔒 escrowed"}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <p className="muted">Tip: open the Marketplace in another tab — your own listings show up there (you can’t buy your own).</p>
      </div>
      {toast && <div className="toast">{toast}</div>}
    </>
  );
}
