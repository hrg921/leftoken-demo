# LefToken — demo (mock)

Clickable prototype for the 1st presentation. Shows the flow only — no real provider integration, payments, or model calls.

| Page | What it shows |
|---|---|
| `/` | Concept, flow, unit economics from the deck |
| `/market` | Escrowed listings → checkout (5% + 5% fee) → settlement steps; "Replay same request" shows the idempotency 409 |
| `/sell` | Mock provider connect → lock credits in escrow → list |
| `/keys` | Issue LefToken keys, 2-line code change, simulate abuse → per-key block |
| `/playground` | Calls the mock OpenAI-compatible endpoint, meters cost |
| `/ledger` | Balanced double-entry transactions with idempotency keys |
| `POST /api/v1/chat/completions` | Mock gateway (OpenAI format). `GET` lists models |

State lives in the browser's localStorage ("Reset demo data" on the home page).

## Run locally
```bash
npm install
npm run dev   # http://localhost:3000
```

## Deploy to Vercel
- **Dashboard:** push this folder to a GitHub repo → vercel.com → Add New Project → import the repo → Deploy (Next.js is auto-detected, no env vars needed).
- **CLI:** `npm i -g vercel && vercel` (then `vercel --prod`).

## Try the mock API with curl
```bash
curl https://<your-app>.vercel.app/api/v1/chat/completions \
  -H "Authorization: Bearer lk-live-demo" -H "Content-Type: application/json" \
  -d '{"model":"gpt-4o-mini","messages":[{"role":"user","content":"hi"}]}'
```
