# SolPulse — Long-Tail Solana Consumer Radar & Live SPL Portfolio Valuator

**SolPulse** is a zero-build, zero-cost consumer Solana analytics application built with pure modern ESM JavaScript, HTML5, CSS3, and inline SVG data visualizations—powered exclusively by the **CoinGecko Public API v3** and **Solana Mainnet JSON-RPC** (read-only).

---

## Key Features

1. **Long-Tail Solana Token Radar**
   - Fetches live Solana ecosystem markets from CoinGecko (`/api/v3/coins/markets?vs_currency=usd&category=solana-ecosystem&order=market_cap_desc&per_page=24&page=1&sparkline=true&price_change_percentage=24h,7d`) with multi-page exploration (`P1`, `P2`, `P3`).
   - Search by token symbol/name, filter by **All**, **Gainers (24h)**, **Losers (24h)**, **Long-Tail (<$500M)**, or **Micro-Cap (<$100M)**, and sort by Market Cap, 24h Gain, 7d Trend, Volume/MCap Turnover Ratio, or Price.
   - Crisp inline **7-day SVG sparklines** and liquidity turnover bars.
   - Smart 90s TTL cache (`localStorage` + memory) with transparent status badges: **`Live CoinGecko API`** vs **`Cached Snapshot (Rate Limited)`** (never fakes live status).

2. **Live Solana Wallet & Portfolio Valuator (Read-Only)**
   - Connect **Phantom** or **Solflare** (`window.solana?.connect()` / `window.solflare?.connect()`) OR paste any Solana Base58 public address OR click one of 3 public ecosystem presets.
   - Queries Solana Mainnet JSON-RPC (`getBalance` + `getTokenAccountsByOwner` for `TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA`) with automatic fallback RPC failover (`api.mainnet-beta.solana.com` -> `solana-rpc.publicnode.com`).
   - Maps SOL + 12 major SPL mints (`USDC`, `USDT`, `JUP`, `BONK`, `WIF`, `PYTH`, `JTO`, `RAY`, `RENDER`, `ORCA`, `MSOL`, `JITOSOL`) to live CoinGecko `/simple/price` USD rates.
   - Renders an interactive **SVG Allocation Donut**, total USD valuation, and **HHI Concentration Risk Score (0–100)**.

3. **Solana Pay / Blink QR & Cross-Rate Quote Simulator**
   - **Cross-Rate Quote Simulator:** Live CoinGecko spot conversion between any supported Solana ecosystem tokens with simulated 0.25% DEX reference spread.
   - **Unsigned Solana Pay & Blink Card Builder:** Generates standard `solana:<recipient>?amount=...&spl-token=...&label=...&memo=...` URIs, a deterministic QR-style SVG card, and an unsigned Solana Action/Blink JSON preview. Zero custody, zero private keys, zero transaction signing.

---

## Architecture (Zero-Build, ₹0 Stack)

```text
solpulse-coingecko-app/
├── index.html               # Accessible semantic layout + inline SVG favicon
├── styles.css               # Responsive dark/light theme system
├── vercel.json              # Static hosting & security headers
├── package.json             # ESM config & Node >=20 test/serve scripts
├── src/
│   ├── app.js               # Browser UI controller & state orchestration
│   ├── coingecko.js         # CoinGecko v3 client, parser, TTL cache, fallback, quote sim
│   ├── solana.js            # Read-only JSON-RPC client, Base58 check, SPL map, HHI valuator
│   ├── solana-pay.js        # Unsigned Solana Pay URI & Blink Action JSON builder
│   └── svg-charts.js        # Zero-dependency Sparkline, Donut & QR-style SVG renderers
└── tests/
    └── solpulse.test.mjs    # Unit & integration tests via node --test
```

---

## Local Development & Verification

**Requirements:** Node.js `>= 20` (zero external `npm` dependencies required).

```bash
# 1. Run all unit & integration tests
npm test
# or directly:
node --test tests/solpulse.test.mjs

# 2. Serve locally on http://localhost:4173
npm run serve
```

## Deploy to Vercel

No build command is required (`Framework Preset: Other`, `Output Directory: .`). Simply deploy the `solpulse-coingecko-app/` directory with `vercel` or connect the repository—`vercel.json` configures headers and static caching automatically.
