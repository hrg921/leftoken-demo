"use client";

import { useStore, krw } from "@/lib/store";

export default function Ledger() {
  const { ledger } = useStore();
  return (
    <>
      <h1>Double-entry ledger</h1>
      <p className="sub">
        Every credit movement is a balanced transaction keyed by an Idempotency-Key. A replayed request hits the same key and is
        rejected — that’s what blocks double sales. (Production: reconciled daily against provider usage.)
      </p>

      <div className="grid" style={{ gap: 12 }}>
        {ledger.map((t) => {
          const dr = t.lines.reduce((a, l) => a + l.debit, 0);
          const cr = t.lines.reduce((a, l) => a + l.credit, 0);
          return (
            <div key={t.id} className="card" style={{ padding: 0, overflowX: "auto" }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "12px 16px", borderBottom: "1px solid var(--line)", flexWrap: "wrap" }}>
                <div>
                  <b>{t.memo}</b>
                  <div className="muted mono" style={{ fontSize: 11.5 }}>{t.id} · Idempotency-Key: {t.idempotencyKey}</div>
                </div>
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <span className="muted">{t.ts}</span>
                  <span className={"pill " + (dr === cr ? "ok" : "bad")}>{dr === cr ? "balanced" : "UNBALANCED"}</span>
                </div>
              </div>
              <table>
                <thead><tr><th>Account</th><th className="num">Debit</th><th className="num">Credit</th></tr></thead>
                <tbody>
                  {t.lines.map((l, i) => (
                    <tr key={i}>
                      <td className="mono" style={{ fontSize: 12.5, paddingLeft: l.credit ? 32 : 12 }}>{l.account}</td>
                      <td className="num">{l.debit ? krw(l.debit) : ""}</td>
                      <td className="num">{l.credit ? krw(l.credit) : ""}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        })}
      </div>
    </>
  );
}
