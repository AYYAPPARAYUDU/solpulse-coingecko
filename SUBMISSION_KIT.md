# Superteam Earn Submission Kit — SolPulse

**Listing:** [Superteam Long Tail: Consumer Apps with CoinGecko Data](https://superteam.fun/earn/listing/long-tail-consumer-apps-with-coingecko-data)  
**Deadline:** December 15, 2026  
**Spend:** ₹0 (100% Public CoinGecko API v3 + Solana Mainnet Public JSON-RPC)

---

## Ready-to-Paste Submission Fields

- **Project Name:** SolPulse
- **One-Line Tagline:** Zero-build Solana consumer radar for discovering long-tail tokens, valuing live SPL wallets with concentration risk scoring, and building unsigned Solana Pay / Blink cards using CoinGecko data.
- **Category / Track:** Consumer Apps · Solana Ecosystem · CoinGecko Data
- **CoinGecko Endpoints Used:**
  - `GET /api/v3/coins/markets?vs_currency=usd&category=solana-ecosystem&order=market_cap_desc&per_page=24&page={1..3}&sparkline=true&price_change_percentage=24h,7d`
  - `GET /api/v3/simple/price?ids=...&vs_currencies=usd&include_24hr_change=true`
- **Tech Stack:** Pure ESM HTML/CSS/JS, Inline SVG Charts (Sparklines, Allocation Donut, QR-style Card), Solana Mainnet JSON-RPC (`getBalance`, `getTokenAccountsByOwner`), Node `>=20` (`node --test`), Vercel Static Hosting.
- **Key Differentiators for Judges:**
  1. **Honest Data Provenance:** Explicit live status badge (`Live CoinGecko API` vs `Cached Snapshot (Rate Limited)`) + RPC failover indicator—never fakes live feeds.
  2. **Actionable Long-Tail Discovery:** Volume-to-Market-Cap turnover bars, `<$500M` / `<$100M` cap badges, 7-day SVG sparklines, and 1-click "Quote →" workflow into the swap simulator.
  3. **Live Read-Only Wallet Intelligence:** Supports Phantom/Solflare browser connect OR any pasted Base58 address + 3 instant public ecosystem presets, calculating USD valuation and Herfindahl-Hirschman Index (HHI) concentration risk (`0–100`).
  4. **Zero-Custody Solana Pay / Blink Builder:** Generates valid `solana:` URIs and Action JSON previews directly from CoinGecko spot quotes without touching private keys.

---

- **Live Vercel URL:** https://solpulse-coingecko.vercel.app
- **Public GitHub Repo:** https://github.com/AYYAPPARAYUDU/solpulse-coingecko
- **Published YouTube Demo:** https://youtu.be/QQy3RfhLKE8

## Pre-Submission Checklist

- [x] Deploy `solpulse-coingecko-app/` to Vercel (`https://solpulse-coingecko.vercel.app`) and verify live HTTPS `/api/solana-rpc` returns `200 OK` with zero console errors.
- [x] Run `node --test tests/solpulse.test.mjs` and confirm all 9/9 tests pass.
- [x] Verify CoinGecko badge shows `Live CoinGecko API` on fresh load and gracefully degrades if rate-limited.
- [x] Test preset address (`2ojv9BAiHUrvsm9gxDe7fJSzbNZSJcxZvf8dqmWGHG8S`) and theme toggle in Chrome.
- [x] Upload demo video (`solpulse-demo.webm`) cleanly to YouTube (`https://youtu.be/QQy3RfhLKE8`).
- [x] Push repo to public GitHub (`https://github.com/AYYAPPARAYUDU/solpulse-coingecko`).
- [ ] Sign in to Superteam Earn (`https://superteam.fun/earn/listing/long-tail-consumer-apps-with-coingecko-data`) and submit Live URL + Repo URL + Video URL (`https://youtu.be/QQy3RfhLKE8`) before **Dec 15, 2026**.

---

## Demo Video Script (Target: 2m 30s, Max: 3m 00s)

### `[0:00 – 0:25]` Hook & Architecture
- **On Screen:** Open SolPulse live URL in browser; point out the top header (`Live CoinGecko API` green pill, Dark/Light theme toggle, KPI telemetry strip).
- **Narration:** *"Hi judges! This is SolPulse—a zero-build, zero-cost consumer Solana app powered strictly by the CoinGecko Public API v3 and read-only Solana Mainnet JSON-RPC. Everything runs directly in the browser with pure ESM modules and inline SVG charts."*

### `[0:25 – 1:05]` Module 1: Long-Tail Solana Token Radar
- **On Screen:** Scroll the Token Radar table, click `Long-Tail (<$500M)` and `Micro-Cap (<$100M)` pills, switch to `Mid-Tail (P2)` or `Deep Long-Tail (P3)`, sort by `Vol / MCap ↓`, and hover a 7-day SVG sparkline.
- **Narration:** *"In Module 1, users discover long-tail Solana movers beyond the top 10. CoinGecko's `coins/markets` endpoint powers 24h and 7d deltas, 7-day SVG sparklines, and a Volume-to-Market-Cap turnover ratio so consumers can spot active micro-caps quickly. If CoinGecko rate-limits with HTTP 429, SolPulse falls back to a cached snapshot and honestly switches the badge to 'Cached Snapshot (Rate Limited)'."*

### `[1:05 – 1:50]` Module 2: Live SPL Portfolio Valuator & HHI Risk
- **On Screen:** Click `"Ecosystem Multi-Token"` preset (or connect Phantom), show the `Solana Mainnet RPC` status badge turn green, show the **SVG Allocation Donut**, **HHI Concentration Risk Score**, and itemized holdings table (`SOL`, `RAY`, `USDC`, `USDT`).
- **Narration:** *"In Module 2, visitors can connect Phantom or Solflare read-only, paste any Solana address, or click a public preset. SolPulse queries live `getBalance` and `getTokenAccountsByOwner` on Mainnet, maps SOL and 12 top SPL mints to CoinGecko `/simple/price` USD feeds, and computes an SVG Allocation Donut alongside an HHI Concentration Risk score."*

### `[1:50 – 2:30]` Module 3: Cross-Rate Simulator & Solana Pay / Blink Card
- **On Screen:** Click `"Quote →"` on a token in the radar (or type `2.5 SOL -> JUP`), click `"Load Quote into Solana Pay Card →"`, show the live `solana:` URI, deterministic QR-style SVG card, and expand the Blink Action JSON preview. Toggle Light Mode at the end.
- **Narration:** *"Finally, Module 3 turns CoinGecko spot rates into an instant cross-rate quote simulator and unsigned Solana Pay & Blink card builder. With one click, a quote populates a valid `solana:` transfer URI, QR-style SVG card, and Blink metadata preview—with zero custody and zero private keys. SolPulse is open source, tested with `node --test`, and live on Vercel. Thanks!"*
