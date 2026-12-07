"use client";

import { createContext, useContext, useEffect, useState, ReactNode } from "react";

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

export type Provider = "OpenAI" | "Anthropic" | "Google";

export type Listing = {
  id: string;
  provider: Provider;
  seller: string;
  faceUsd: number; // credit face value in USD (1-dollar units)
  priceKrw: number; // asking price in KRW
  expiresInDays: number;
  status: "escrowed" | "sold";
  mine?: boolean;
};

export type LedgerLine = { account: string; debit: number; credit: number };
export type LedgerTx = {
  id: string;
  ts: string;
  idempotencyKey: string;
  memo: string;
  lines: LedgerLine[];
};

export type ApiKey = {
  id: string;
  key: string;
  label: string;
  createdAt: string;
  status: "active" | "blocked" | "revoked";
  calls: number;
};

export type ConnectedAccount = {
  provider: Provider;
  balanceUsd: number;
  expiresInDays: number;
  lockedUsd: number;
};

type State = {
  listings: Listing[];
  creditsUsd: number; // buyer's spendable balance via LefToken keys
  ledger: LedgerTx[];
  keys: ApiKey[];
  usedIdempotencyKeys: string[];
  connected: ConnectedAccount | null;
  sellerPayoutKrw: number;
};

/* ------------------------------------------------------------------ */
/*  Economics (matches the deck: 10% combined take rate, 5% + 5%)      */
/* ------------------------------------------------------------------ */

export const USD_KRW = 1400;
export const BUYER_FEE = 0.05;
export const SELLER_FEE = 0.05;

export function quote(priceKrw: number, faceUsd: number) {
  const buyerFee = Math.round(priceKrw * BUYER_FEE);
  const sellerFee = Math.round(priceKrw * SELLER_FEE);
  const listKrw = faceUsd * USD_KRW;
  const buyerPays = priceKrw + buyerFee;
  return {
    listKrw,
    buyerFee,
    sellerFee,
    buyerPays,
    sellerGets: priceKrw - sellerFee,
    platformFee: buyerFee + sellerFee,
    buyerSavingPct: Math.max(0, Math.round((1 - buyerPays / listKrw) * 100)),
  };
}

export const krw = (n: number) => "₩" + Math.round(n).toLocaleString("ko-KR");
export const usd = (n: number) => "$" + n.toLocaleString("en-US", { maximumFractionDigits: 2 });

const rid = (p: string) => p + "_" + Math.random().toString(36).slice(2, 10);
const now = () => new Date().toISOString().replace("T", " ").slice(0, 19);

/* ------------------------------------------------------------------ */
/*  Seed data                                                          */
/* ------------------------------------------------------------------ */

const seedListings: Listing[] = [
  { id: "lst_8f2a", provider: "OpenAI", seller: "KU AI Lab · grad", faceUsd: 18, priceKrw: 20000, expiresInDays: 21, status: "escrowed" },
  { id: "lst_3c91", provider: "Anthropic", seller: "SNU NLP Lab", faceUsd: 50, priceKrw: 52000, expiresInDays: 44, status: "escrowed" },
  { id: "lst_77de", provider: "Google", seller: "Hackathon winner", faceUsd: 100, priceKrw: 98000, expiresInDays: 9, status: "escrowed" },
  { id: "lst_b014", provider: "OpenAI", seller: "Yonsei startup club", faceUsd: 30, priceKrw: 33000, expiresInDays: 63, status: "escrowed" },
  { id: "lst_e5a7", provider: "Anthropic", seller: "KAIST robotics", faceUsd: 10, priceKrw: 11500, expiresInDays: 120, status: "escrowed" },
  { id: "lst_0d3f", provider: "OpenAI", seller: "Research grant leftover", faceUsd: 200, priceKrw: 196000, expiresInDays: 15, status: "escrowed" },
];

const seedLedger: LedgerTx[] = seedListings.map((l, i) => ({
  id: "tx_seed" + i,
  ts: "2026-12-0" + (1 + (i % 6)) + " 09:1" + i + ":00",
  idempotencyKey: "idem_lock_" + l.id,
  memo: `Escrow lock · ${l.provider} $${l.faceUsd} (${l.id})`,
  lines: [
    { account: `Escrow:${l.provider}Credits`, debit: l.faceUsd * USD_KRW, credit: 0 },
    { account: `Seller:${l.seller}:Credits`, debit: 0, credit: l.faceUsd * USD_KRW },
  ],
}));

const initial: State = {
  listings: seedListings,
  creditsUsd: 0,
  ledger: seedLedger,
  keys: [],
  usedIdempotencyKeys: seedLedger.map((t) => t.idempotencyKey),
  connected: null,
  sellerPayoutKrw: 0,
};

/* ------------------------------------------------------------------ */
/*  Store                                                              */
/* ------------------------------------------------------------------ */

type Ctx = State & {
  buy: (listingId: string, idempotencyKey: string) => { ok: true } | { ok: false; code: number; error: string };
  connect: (p: Provider) => void;
  disconnect: () => void;
  lockAndList: (faceUsd: number, priceKrw: number) => void;
  issueKey: (label: string) => ApiKey;
  setKeyStatus: (id: string, status: ApiKey["status"]) => void;
  recordCall: (keyId: string, costUsd: number) => void;
  reset: () => void;
};

const StoreCtx = createContext<Ctx | null>(null);
const LS_KEY = "leftoken-demo-v1";

export function StoreProvider({ children }: { children: ReactNode }) {
  const [s, setS] = useState<State>(initial);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (raw) setS(JSON.parse(raw));
    } catch {}
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(s));
    } catch {}
  }, [s, loaded]);

  const api: Ctx = {
    ...s,

    buy(listingId, idempotencyKey) {
      if (s.usedIdempotencyKeys.includes(idempotencyKey)) {
        return { ok: false, code: 409, error: `Duplicate Idempotency-Key "${idempotencyKey}" — request already processed, no second sale.` };
      }
      const l = s.listings.find((x) => x.id === listingId);
      if (!l) return { ok: false, code: 404, error: "Listing not found" };
      if (l.status !== "escrowed") {
        return { ok: false, code: 409, error: "Listing already settled — escrowed credit can only be sold once." };
      }
      const q = quote(l.priceKrw, l.faceUsd);
      const face = l.faceUsd * USD_KRW;
      const tx: LedgerTx = {
        id: rid("tx"),
        ts: now(),
        idempotencyKey,
        memo: `Trade settled · ${l.provider} $${l.faceUsd} (${l.id})`,
        lines: [
          { account: "PG:Settlement (payout agency)", debit: q.buyerPays, credit: 0 },
          { account: `Seller:${l.seller}:PayoutPayable`, debit: 0, credit: q.sellerGets },
          { account: "LefToken:FeeRevenue", debit: 0, credit: q.platformFee },
          { account: `Escrow:${l.provider}Credits`, debit: 0, credit: face },
          { account: "Buyer:GatewayCredits", debit: face, credit: 0 },
        ],
      };
      setS((p) => ({
        ...p,
        listings: p.listings.map((x) => (x.id === listingId ? { ...x, status: "sold" } : x)),
        creditsUsd: p.creditsUsd + l.faceUsd,
        ledger: [tx, ...p.ledger],
        usedIdempotencyKeys: [...p.usedIdempotencyKeys, idempotencyKey],
        sellerPayoutKrw: l.mine ? p.sellerPayoutKrw + q.sellerGets : p.sellerPayoutKrw,
      }));
      return { ok: true };
    },

    connect(provider) {
      const bal = provider === "OpenAI" ? 1599.72 : provider === "Anthropic" ? 420 : 300;
      setS((p) => ({ ...p, connected: { provider, balanceUsd: bal, expiresInDays: 34, lockedUsd: 0 } }));
    },

    disconnect() {
      setS((p) => ({ ...p, connected: null }));
    },

    lockAndList(faceUsd, priceKrw) {
      if (!s.connected) return;
      const c = s.connected;
      const id = rid("lst").slice(0, 8);
      const listing: Listing = {
        id,
        provider: c.provider,
        seller: "You",
        faceUsd,
        priceKrw,
        expiresInDays: c.expiresInDays,
        status: "escrowed",
        mine: true,
      };
      const key = "idem_lock_" + id;
      const tx: LedgerTx = {
        id: rid("tx"),
        ts: now(),
        idempotencyKey: key,
        memo: `Escrow lock · ${c.provider} $${faceUsd} (${id})`,
        lines: [
          { account: `Escrow:${c.provider}Credits`, debit: faceUsd * USD_KRW, credit: 0 },
          { account: "Seller:You:Credits", debit: 0, credit: faceUsd * USD_KRW },
        ],
      };
      setS((p) => ({
        ...p,
        connected: p.connected && { ...p.connected, balanceUsd: +(p.connected.balanceUsd - faceUsd).toFixed(2), lockedUsd: p.connected.lockedUsd + faceUsd },
        listings: [listing, ...p.listings],
        ledger: [tx, ...p.ledger],
        usedIdempotencyKeys: [...p.usedIdempotencyKeys, key],
      }));
    },

    issueKey(label) {
      const k: ApiKey = {
        id: rid("key"),
        key: "lk-live-" + Array.from({ length: 32 }, () => "abcdef0123456789"[Math.floor(Math.random() * 16)]).join(""),
        label: label || "default",
        createdAt: now(),
        status: "active",
        calls: 0,
      };
      setS((p) => ({ ...p, keys: [k, ...p.keys] }));
      return k;
    },

    setKeyStatus(id, status) {
      setS((p) => ({ ...p, keys: p.keys.map((k) => (k.id === id ? { ...k, status } : k)) }));
    },

    recordCall(keyId, costUsd) {
      setS((p) => ({
        ...p,
        creditsUsd: Math.max(0, +(p.creditsUsd - costUsd).toFixed(6)),
        keys: p.keys.map((k) => (k.id === keyId ? { ...k, calls: k.calls + 1 } : k)),
      }));
    },

    reset() {
      setS(initial);
    },
  };

  return <StoreCtx.Provider value={api}>{children}</StoreCtx.Provider>;
}

export function useStore() {
  const c = useContext(StoreCtx);
  if (!c) throw new Error("useStore outside provider");
  return c;
}
