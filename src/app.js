/**
 * @fileoverview SolPulse Browser Application Entry Point (Zero-Build ESM).
 */

import {
  calculateCrossRateQuote,
  fetchSimplePrices,
  fetchSolanaMarkets
} from './coingecko.js';
import {
  fetchWalletHoldings,
  isValidSolanaAddress,
  PORTFOLIO_COINGECKO_IDS,
  PRESET_PUBLIC_ADDRESSES,
  SPL_TOKEN_MINT_MAP,
  valuatePortfolio
} from './solana.js';
import { buildBlinkActionPreview, buildSolanaPayUri } from './solana-pay.js';
import {
  formatCompactUsd,
  renderAllocationDonutSvg,
  renderQrMatrixSvg,
  renderSparklineSvg
} from './svg-charts.js';

const THEME_STORAGE_KEY = 'solpulse_theme';

const state = {
  theme: 'dark',
  radarPage: 1,
  searchQuery: '',
  filterMode: 'all',
  sortMode: 'mcap_desc',
  markets: [],
  marketsStatus: { status: 'neutral', label: 'Loading...', updatedAt: null },
  simplePrices: {},
  pricesStatus: { status: 'neutral', label: 'Loading...', updatedAt: null },
  activeWallet: '',
  lastWalletResult: null,
  lastPortfolio: null
};

const el = {
  cgBadge: document.getElementById('cg-status-badge'),
  cgText: document.getElementById('cg-status-text'),
  refreshBtn: document.getElementById('refresh-all-btn'),
  themeBtn: document.getElementById('theme-toggle-btn'),
  themeLabel: document.getElementById('theme-toggle-label'),
  kpiMcap: document.getElementById('kpi-total-mcap'),
  kpiUpdated: document.getElementById('kpi-updated-at'),
  kpiVol: document.getElementById('kpi-total-vol'),
  kpiTurnover: document.getElementById('kpi-avg-turnover'),
  kpiMover: document.getElementById('kpi-top-mover'),
  kpiMoverDelta: document.getElementById('kpi-top-mover-delta'),
  kpiLongtail: document.getElementById('kpi-longtail-count'),
  kpiMicro: document.getElementById('kpi-micro-count'),
  radarSearch: document.getElementById('radar-search'),
  radarSort: document.getElementById('radar-sort'),
  radarMetaNote: document.getElementById('radar-meta-note'),
  radarTbody: document.getElementById('radar-tbody'),
  rpcBadge: document.getElementById('rpc-status-badge'),
  rpcText: document.getElementById('rpc-status-text'),
  walletForm: document.getElementById('wallet-form'),
  walletInput: document.getElementById('wallet-address-input'),
  analyzeWalletBtn: document.getElementById('analyze-wallet-btn'),
  connectWalletBtn: document.getElementById('connect-wallet-btn'),
  presetButtons: document.getElementById('preset-buttons'),
  walletFeedback: document.getElementById('wallet-feedback'),
  donutContainer: document.getElementById('portfolio-donut-container'),
  concentrationScore: document.getElementById('concentration-score'),
  concentrationBar: document.getElementById('concentration-bar'),
  concentrationLabel: document.getElementById('concentration-label'),
  unmappedNote: document.getElementById('unmapped-note'),
  activeWalletDisplay: document.getElementById('active-wallet-display'),
  useInPayBtn: document.getElementById('use-in-pay-btn'),
  holdingsTbody: document.getElementById('holdings-tbody'),
  swapFromAmount: document.getElementById('swap-from-amount'),
  swapFromToken: document.getElementById('swap-from-token'),
  swapToOutput: document.getElementById('swap-to-output'),
  swapToToken: document.getElementById('swap-to-token'),
  swapFlipBtn: document.getElementById('swap-flip-btn'),
  swapQuoteDetails: document.getElementById('swap-quote-details'),
  applyQuoteBtn: document.getElementById('apply-quote-to-pay-btn'),
  payRecipient: document.getElementById('pay-recipient'),
  payAmount: document.getElementById('pay-amount'),
  payToken: document.getElementById('pay-token'),
  payLabel: document.getElementById('pay-label'),
  payMemo: document.getElementById('pay-memo'),
  payQrContainer: document.getElementById('pay-qr-container'),
  payError: document.getElementById('pay-error'),
  payUriOutput: document.getElementById('pay-uri-output'),
  copyPayUriBtn: document.getElementById('copy-pay-uri-btn'),
  openPayUriLink: document.getElementById('open-pay-uri-link'),
  blinkJsonPreview: document.getElementById('blink-json-preview')
};

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isSafeHttpUrl(url) {
  return typeof url === 'string' && /^https:\/\//i.test(url);
}

function formatPrice(value) {
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) return '$0.00';
  if (num >= 1000) return `$${num.toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
  if (num >= 1) return `$${num.toFixed(2)}`;
  if (num >= 0.01) return `$${num.toFixed(4)}`;
  if (num >= 0.0001) return `$${num.toFixed(6)}`;
  return `$${num.toFixed(8)}`;
}

function formatTokenAmount(value) {
  const num = Number(value);
  if (!Number.isFinite(num) || num === 0) return '0';
  if (num >= 1_000_000) return num.toLocaleString('en-US', { maximumFractionDigits: 0 });
  if (num >= 1) return num.toLocaleString('en-US', { maximumFractionDigits: 4 });
  return num.toPrecision(4);
}

function formatSignedPct(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return '0.00%';
  const prefix = num > 0 ? '+' : '';
  return `${prefix}${num.toFixed(2)}%`;
}

function formatTime(ts) {
  if (!ts) return 'Just now';
  return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

/* ---------------- Theme Management ---------------- */

function applyTheme(theme) {
  state.theme = theme === 'light' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', state.theme);
  const isDark = state.theme === 'dark';
  el.themeBtn.setAttribute('aria-pressed', String(isDark));
  el.themeLabel.textContent = isDark ? 'Light Mode' : 'Dark Mode';
  try {
    localStorage.setItem(THEME_STORAGE_KEY, state.theme);
  } catch {
    // Ignore storage errors
  }
}

function initTheme() {
  let saved = null;
  try {
    saved = localStorage.getItem(THEME_STORAGE_KEY);
  } catch {
    saved = null;
  }
  if (saved === 'light' || saved === 'dark') {
    applyTheme(saved);
    return;
  }
  const prefersLight = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-color-scheme: light)').matches;
  applyTheme(prefersLight ? 'light' : 'dark');
}

/* ---------------- CoinGecko Data & KPIs ---------------- */

function updateCoinGeckoStatusBadge() {
  const isRateLimited =
    state.marketsStatus.status !== 'live' || state.pricesStatus.status !== 'live';
  const label = isRateLimited
    ? 'Cached Snapshot (Rate Limited)'
    : 'Live CoinGecko API';

  el.cgBadge.className = `status-pill ${isRateLimited ? 'status-warn' : 'status-live'}`;
  el.cgText.textContent = label;
}

function renderKpis() {
  const coins = state.markets;
  if (!coins.length) return;

  const totalMcap = coins.reduce((acc, c) => acc + c.marketCap, 0);
  const totalVol = coins.reduce((acc, c) => acc + c.volume24h, 0);
  const avgTurnover = totalMcap > 0 ? (totalVol / totalMcap) * 100 : 0;

  const topMover = [...coins].sort((a, b) => b.change24h - a.change24h)[0];
  const longTailCount = coins.filter((c) => c.isLongTail).length;
  const microCount = coins.filter((c) => c.isMicroCap).length;

  el.kpiMcap.textContent = formatCompactUsd(totalMcap);
  el.kpiUpdated.textContent = `Updated ${formatTime(state.marketsStatus.updatedAt)}`;
  el.kpiVol.textContent = formatCompactUsd(totalVol);
  el.kpiTurnover.textContent = `Slice Vol/MCap: ${avgTurnover.toFixed(2)}%`;

  if (topMover) {
    el.kpiMover.textContent = topMover.symbol;
    el.kpiMoverDelta.textContent = `${formatSignedPct(topMover.change24h)} (24h)`;
    el.kpiMoverDelta.style.color = topMover.change24h >= 0 ? 'var(--pos)' : 'var(--neg)';
  }

  el.kpiLongtail.textContent = `${longTailCount} / ${coins.length}`;
  el.kpiMicro.textContent = `Micro-cap (<$100M): ${microCount}`;
}

/* ---------------- Token Radar ---------------- */

function getFilteredCoins() {
  const q = state.searchQuery.trim().toLowerCase();
  let list = state.markets.filter((coin) => {
    if (q) {
      const match =
        coin.symbol.toLowerCase().includes(q) ||
        coin.name.toLowerCase().includes(q) ||
        coin.id.toLowerCase().includes(q);
      if (!match) return false;
    }
    if (state.filterMode === 'gainers') return coin.change24h > 0;
    if (state.filterMode === 'losers') return coin.change24h < 0;
    if (state.filterMode === 'longtail') return coin.isLongTail;
    if (state.filterMode === 'micro') return coin.isMicroCap;
    return true;
  });

  const sorters = {
    mcap_desc: (a, b) => b.marketCap - a.marketCap,
    change24_desc: (a, b) => b.change24h - a.change24h,
    change7d_desc: (a, b) => b.change7d - a.change7d,
    turnover_desc: (a, b) => b.volToMcap - a.volToMcap,
    price_desc: (a, b) => b.price - a.price
  };
  list.sort(sorters[state.sortMode] || sorters.mcap_desc);
  return list;
}

function renderRadarTable() {
  const filtered = getFilteredCoins();
  const originText =
    state.marketsStatus.status === 'live'
      ? `Showing ${filtered.length} of ${state.markets.length} live CoinGecko Solana ecosystem tokens (Page ${state.radarPage}).`
      : `Showing ${filtered.length} of ${state.markets.length} tokens from Cached Snapshot (Rate Limited).`;

  el.radarMetaNote.textContent = originText;

  if (!filtered.length) {
    el.radarTbody.innerHTML =
      '<tr><td colspan="9" class="empty-cell">No tokens match the current filter. Try switching to "All" or "Mid-Tail (P2)" / "Deep Long-Tail (P3)".</td></tr>';
    return;
  }

  el.radarTbody.innerHTML = filtered
    .map((coin, index) => {
      const safeName = escapeHtml(coin.name);
      const safeSym = escapeHtml(coin.symbol);
      const safeId = escapeHtml(coin.id);
      const rank = coin.marketCapRank || index + 1;
      const d24Class = coin.change24h >= 0 ? 'delta-pos' : 'delta-neg';
      const d7Class = coin.change7d >= 0 ? 'delta-pos' : 'delta-neg';
      const turnoverPct = coin.volToMcap * 100;
      const barWidth = Math.min(100, Math.round(turnoverPct * 2.5));

      const avatar = isSafeHttpUrl(coin.image)
        ? `<img class="token-avatar" src="${escapeHtml(coin.image)}" alt="" loading="lazy" />`
        : `<span class="token-fallback-icon" aria-hidden="true">${safeSym.slice(0, 3)}</span>`;

      let tierBadge = '';
      if (coin.isMicroCap) {
        tierBadge = '<span class="cap-badge micro">MICRO</span>';
      } else if (coin.isLongTail) {
        tierBadge = '<span class="cap-badge">LONG-TAIL</span>';
      }

      const sparkline = renderSparklineSvg(coin.sparkline, {
        label: `${coin.symbol} 7-day price trend`
      });

      return `<tr>
        <td>${escapeHtml(rank)}</td>
        <td>
          <div class="token-cell">
            ${avatar}
            <div class="token-name-wrap">
              <div class="token-sym-row">
                <span class="token-symbol">${safeSym}</span>
                ${tierBadge}
              </div>
              <span class="token-name" title="${safeName}">${safeName}</span>
            </div>
          </div>
        </td>
        <td class="num mono">${escapeHtml(formatPrice(coin.price))}</td>
        <td class="num"><span class="delta-pill ${d24Class}">${escapeHtml(formatSignedPct(coin.change24h))}</span></td>
        <td class="num"><span class="delta-pill ${d7Class}">${escapeHtml(formatSignedPct(coin.change7d))}</span></td>
        <td class="num mono">${escapeHtml(formatCompactUsd(coin.marketCap))}</td>
        <td class="num">
          <div class="turnover-wrap">
            <span class="mono">${turnoverPct.toFixed(1)}%</span>
            <span class="turnover-bar" aria-hidden="true"><span class="turnover-fill" style="width:${barWidth}%"></span></span>
          </div>
        </td>
        <td>${sparkline}</td>
        <td class="num">
          <button type="button" class="btn btn-ghost btn-sm radar-quote-btn" data-symbol="${safeSym}" data-id="${safeId}">
            Quote &rarr;
          </button>
        </td>
      </tr>`;
    })
    .join('');
}

/* ---------------- Portfolio Valuator ---------------- */

function getCombinedPricesByCoinId() {
  const combined = { ...state.simplePrices };
  for (const coin of state.markets) {
    if (!combined[coin.id] && coin.price > 0) {
      combined[coin.id] = {
        usd: coin.price,
        usd_24h_change: coin.change24h
      };
    }
  }
  return combined;
}

function setWalletFeedback(message = '', isError = false) {
  if (!message) {
    el.walletFeedback.hidden = true;
    el.walletFeedback.textContent = '';
    el.walletFeedback.classList.remove('is-error');
    return;
  }
  el.walletFeedback.hidden = false;
  el.walletFeedback.textContent = message;
  el.walletFeedback.classList.toggle('is-error', isError);
}

function renderPortfolio() {
  const portfolio = state.lastPortfolio;
  const walletResult = state.lastWalletResult;

  if (!portfolio || !walletResult) {
    el.donutContainer.innerHTML = renderAllocationDonutSvg([], 0);
    return;
  }

  el.donutContainer.innerHTML = renderAllocationDonutSvg(portfolio.items, portfolio.totalUsd);
  el.activeWalletDisplay.textContent = walletResult.address;
  el.useInPayBtn.disabled = false;

  el.concentrationScore.textContent = `${portfolio.concentrationScore} / 100`;
  el.concentrationBar.style.width = `${portfolio.concentrationScore}%`;
  const barColor =
    portfolio.riskLevel === 'high'
      ? 'var(--neg)'
      : portfolio.riskLevel === 'elevated'
        ? 'var(--warn)'
        : portfolio.riskLevel === 'moderate'
          ? 'var(--accent-cyan)'
          : 'var(--pos)';
  el.concentrationBar.style.background = barColor;
  el.concentrationLabel.textContent = portfolio.riskLabel;
  el.unmappedNote.textContent =
    walletResult.unmappedTokenCount > 0
      ? `+${walletResult.unmappedTokenCount} unmapped SPL account(s)`
      : 'All active mapped SPLs valued';

  if (!portfolio.items.length) {
    el.holdingsTbody.innerHTML =
      '<tr><td colspan="6" class="empty-cell">This address currently has 0 SOL and 0 supported SPL balances.</td></tr>';
    return;
  }

  el.holdingsTbody.innerHTML = portfolio.items
    .map((item) => {
      const d24Class = item.change24h >= 0 ? 'delta-pos' : 'delta-neg';
      return `<tr>
        <td>
          <span class="asset-dot" style="background:${escapeHtml(item.color)}" aria-hidden="true"></span>
          <strong>${escapeHtml(item.symbol)}</strong>
        </td>
        <td class="num mono">${escapeHtml(formatTokenAmount(item.amount))}</td>
        <td class="num mono">${escapeHtml(formatPrice(item.unitPriceUsd))}</td>
        <td class="num"><span class="delta-pill ${d24Class}">${escapeHtml(formatSignedPct(item.change24h))}</span></td>
        <td class="num mono"><strong>${escapeHtml(formatCompactUsd(item.usdValue))}</strong></td>
        <td class="num mono">${item.sharePct.toFixed(1)}%</td>
      </tr>`;
    })
    .join('');
}

async function loadWalletPortfolio(address) {
  const clean = address.trim();
  if (!isValidSolanaAddress(clean)) {
    setWalletFeedback('Please enter a valid Solana Base58 address (32-44 characters).', true);
    return;
  }

  setWalletFeedback('');
  el.analyzeWalletBtn.disabled = true;
  el.analyzeWalletBtn.textContent = 'Querying RPC...';
  el.rpcBadge.className = 'status-pill status-neutral';
  el.rpcText.textContent = 'Querying Solana RPC...';

  try {
    const result = await fetchWalletHoldings(clean);
    state.activeWallet = result.address;
    state.lastWalletResult = result;
    state.lastPortfolio = valuatePortfolio(result.holdings, getCombinedPricesByCoinId());

    el.rpcBadge.className = `status-pill ${result.isFallbackRpc ? 'status-warn' : 'status-live'}`;
    el.rpcText.textContent = result.rpcLabel;

    if (!el.payRecipient.value.trim()) {
      el.payRecipient.value = result.address;
      updateSolanaPayCard();
    }

    renderPortfolio();
  } catch (err) {
    el.rpcBadge.className = 'status-pill status-warn';
    el.rpcText.textContent = 'RPC Unavailable';
    setWalletFeedback(err.message || 'Unable to query Solana Mainnet RPC right now.', true);
  } finally {
    el.analyzeWalletBtn.disabled = false;
    el.analyzeWalletBtn.textContent = 'Valuate Portfolio';
  }
}

async function handleConnectBrowserWallet() {
  setWalletFeedback('');
  const provider = window.phantom?.solana || window.solana || window.solflare;

  if (!provider || typeof provider.connect !== 'function') {
    setWalletFeedback(
      'No Phantom or Solflare extension detected in this browser. Paste any Solana public address or click a preset above for instant read-only valuation.',
      false
    );
    return;
  }

  try {
    const resp = await provider.connect();
    const pubkey = resp?.publicKey?.toString?.() || provider.publicKey?.toString?.();
    if (!pubkey || !isValidSolanaAddress(pubkey)) {
      throw new Error('Wallet connected, but no public key was returned.');
    }
    el.walletInput.value = pubkey;
    await loadWalletPortfolio(pubkey);
  } catch (err) {
    setWalletFeedback(`Wallet connection cancelled or unavailable (${err?.message || 'Unknown error'}).`, false);
  }
}

function renderPresetButtons() {
  el.presetButtons.innerHTML = PRESET_PUBLIC_ADDRESSES.map(
    (preset) =>
      `<button type="button" class="btn btn-ghost btn-sm preset-btn" data-address="${escapeHtml(preset.address)}" title="${escapeHtml(preset.note)}">${escapeHtml(preset.label)}</button>`
  ).join('');
}

/* ---------------- Swap Quote Simulator & Solana Pay Card ---------------- */

function getPricesBySymbol() {
  const bySymbol = {};
  const byId = getCombinedPricesByCoinId();

  for (const token of Object.values(SPL_TOKEN_MINT_MAP)) {
    const entry = byId[token.coingeckoId];
    if (entry?.usd > 0) {
      bySymbol[token.symbol] = entry.usd;
    }
  }
  for (const coin of state.markets) {
    if (coin.price > 0 && !bySymbol[coin.symbol]) {
      bySymbol[coin.symbol] = coin.price;
    }
  }
  return bySymbol;
}

function populateStudioSelects() {
  const pricesBySymbol = getPricesBySymbol();
  const prevFrom = el.swapFromToken.value || 'SOL';
  const prevTo = el.swapToToken.value || 'USDC';

  const symbolList = Object.keys(pricesBySymbol);
  const optionsHtml = symbolList
    .map((sym) => `<option value="${escapeHtml(sym)}">${escapeHtml(sym)}</option>`)
    .join('');

  el.swapFromToken.innerHTML = optionsHtml;
  el.swapToToken.innerHTML = optionsHtml;

  el.swapFromToken.value = pricesBySymbol[prevFrom] ? prevFrom : symbolList[0] || 'SOL';
  el.swapToToken.value = pricesBySymbol[prevTo] ? prevTo : symbolList[1] || 'USDC';

  const prevPayToken = el.payToken.value || SPL_TOKEN_MINT_MAP.So11111111111111111111111111111111111111112.mint;
  el.payToken.innerHTML = Object.values(SPL_TOKEN_MINT_MAP)
    .map(
      (t) =>
        `<option value="${escapeHtml(t.mint)}" data-symbol="${escapeHtml(t.symbol)}">${escapeHtml(t.symbol)} &mdash; ${escapeHtml(t.name)}</option>`
    )
    .join('');
  el.payToken.value = SPL_TOKEN_MINT_MAP[prevPayToken] ? prevPayToken : Object.keys(SPL_TOKEN_MINT_MAP)[0];
}

function updateSwapQuote() {
  const pricesBySymbol = getPricesBySymbol();
  const quote = calculateCrossRateQuote({
    fromSymbol: el.swapFromToken.value,
    toSymbol: el.swapToToken.value,
    amount: el.swapFromAmount.value,
    pricesBySymbol
  });

  if (!quote.ok) {
    el.swapToOutput.value = '—';
    el.swapQuoteDetails.textContent = quote.error;
    return;
  }

  el.swapToOutput.value = formatTokenAmount(quote.estimatedOutput);
  el.swapQuoteDetails.innerHTML = `
    <div><strong>Spot Reference:</strong> 1 ${escapeHtml(quote.fromSymbol)} &asymp; ${escapeHtml(formatTokenAmount(quote.spotRate))} ${escapeHtml(quote.toSymbol)}</div>
    <div><strong>USD Notional:</strong> ${escapeHtml(formatCompactUsd(quote.usdValue))} (CoinGecko spot)</div>
    <div><strong>Simulated Spread:</strong> -${quote.simulatedSpreadPct.toFixed(2)}% DEX liquidity reference (read-only simulation)</div>
  `;
}

function updateSolanaPayCard() {
  const recipient = el.payRecipient.value.trim();
  const amount = el.payAmount.value.trim();
  const mint = el.payToken.value;
  const label = el.payLabel.value;
  const memo = el.payMemo.value;

  const res = buildSolanaPayUri({
    recipient,
    amount,
    splTokenMint: mint,
    label,
    memo
  });

  if (!res.ok) {
    el.payError.hidden = false;
    el.payError.textContent = res.error;
    el.payError.classList.add('is-error');
    el.payUriOutput.value = '';
    el.openPayUriLink.href = '#pay-section';
    el.payQrContainer.innerHTML = renderQrMatrixSvg('solana:invalid');
    el.blinkJsonPreview.textContent = '{}';
    return;
  }

  el.payError.hidden = true;
  el.payUriOutput.value = res.uri;
  el.openPayUriLink.href = res.uri;
  el.payQrContainer.innerHTML = renderQrMatrixSvg(res.uri);

  const tokenMeta = SPL_TOKEN_MINT_MAP[mint];
  const pricesBySymbol = getPricesBySymbol();
  const usdPrice = tokenMeta ? pricesBySymbol[tokenMeta.symbol] : null;
  const usdEstimate = usdPrice && Number(amount) > 0 ? Number(amount) * usdPrice : null;

  const blink = buildBlinkActionPreview({
    recipient,
    amount: amount || 1,
    symbol: tokenMeta?.symbol || 'SOL',
    label,
    usdEstimate
  });
  el.blinkJsonPreview.textContent = JSON.stringify(blink, null, 2);
}

/* ---------------- Data Fetching Orchestrator ---------------- */

async function loadMarketsPage(page, forceRefresh = false) {
  state.radarPage = page;
  const result = await fetchSolanaMarkets({ page, forceRefresh });
  state.markets = result.coins;
  state.marketsStatus = {
    status: result.sourceStatus,
    label: result.statusLabel,
    updatedAt: result.updatedAt
  };
  updateCoinGeckoStatusBadge();
  renderKpis();
  renderRadarTable();
  populateStudioSelects();
  updateSwapQuote();
  updateSolanaPayCard();
}

async function loadPortfolioPrices(forceRefresh = false) {
  const result = await fetchSimplePrices(PORTFOLIO_COINGECKO_IDS, { forceRefresh });
  state.simplePrices = result.prices;
  state.pricesStatus = {
    status: result.sourceStatus,
    label: result.statusLabel,
    updatedAt: result.updatedAt
  };
  updateCoinGeckoStatusBadge();
  populateStudioSelects();
  updateSwapQuote();
  if (state.lastWalletResult) {
    state.lastPortfolio = valuatePortfolio(
      state.lastWalletResult.holdings,
      getCombinedPricesByCoinId()
    );
    renderPortfolio();
  }
  updateSolanaPayCard();
}

/* ---------------- Event Listeners & Init ---------------- */

function wireEvents() {
  el.themeBtn.addEventListener('click', () => {
    applyTheme(state.theme === 'dark' ? 'light' : 'dark');
  });

  el.refreshBtn.addEventListener('click', async () => {
    el.refreshBtn.disabled = true;
    el.refreshBtn.textContent = 'Syncing...';
    await Promise.all([
      loadMarketsPage(state.radarPage, true),
      loadPortfolioPrices(true)
    ]);
    el.refreshBtn.disabled = false;
    el.refreshBtn.textContent = 'Refresh';
  });

  document.querySelectorAll('.tier-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const page = Number(btn.dataset.page || 1);
      document.querySelectorAll('.tier-btn').forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      await loadMarketsPage(page, false);
    });
  });

  el.radarSearch.addEventListener('input', (e) => {
    state.searchQuery = e.target.value;
    renderRadarTable();
  });

  document.querySelectorAll('.pill-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.pill-btn').forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      state.filterMode = btn.dataset.filter || 'all';
      renderRadarTable();
    });
  });

  el.radarSort.addEventListener('change', (e) => {
    state.sortMode = e.target.value;
    renderRadarTable();
  });

  el.radarTbody.addEventListener('click', (e) => {
    const btn = e.target.closest('.radar-quote-btn');
    if (!btn) return;
    const symbol = btn.dataset.symbol;
    if (symbol && [...el.swapFromToken.options].some((o) => o.value === symbol)) {
      el.swapFromToken.value = symbol;
      if (el.swapToToken.value === symbol) {
        el.swapToToken.value = symbol === 'USDC' ? 'SOL' : 'USDC';
      }
      updateSwapQuote();
      document.getElementById('pay-section')?.scrollIntoView({ behavior: 'smooth' });
    }
  });

  el.walletForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    await loadWalletPortfolio(el.walletInput.value);
  });

  el.connectWalletBtn.addEventListener('click', handleConnectBrowserWallet);

  el.presetButtons.addEventListener('click', async (e) => {
    const btn = e.target.closest('.preset-btn');
    if (!btn) return;
    const addr = btn.dataset.address;
    if (addr) {
      el.walletInput.value = addr;
      await loadWalletPortfolio(addr);
    }
  });

  el.useInPayBtn.addEventListener('click', () => {
    if (!state.activeWallet) return;
    el.payRecipient.value = state.activeWallet;
    updateSolanaPayCard();
    document.getElementById('pay-section')?.scrollIntoView({ behavior: 'smooth' });
  });

  [el.swapFromAmount, el.swapFromToken, el.swapToToken].forEach((input) => {
    input.addEventListener('input', updateSwapQuote);
    input.addEventListener('change', updateSwapQuote);
  });

  el.swapFlipBtn.addEventListener('click', () => {
    const fromVal = el.swapFromToken.value;
    el.swapFromToken.value = el.swapToToken.value;
    el.swapToToken.value = fromVal;
    updateSwapQuote();
  });

  el.applyQuoteBtn.addEventListener('click', () => {
    const sym = el.swapFromToken.value;
    const amt = el.swapFromAmount.value;
    const matchingMint = Object.values(SPL_TOKEN_MINT_MAP).find((t) => t.symbol === sym);
    if (matchingMint) {
      el.payToken.value = matchingMint.mint;
    }
    if (Number(amt) > 0) {
      el.payAmount.value = amt;
    }
    updateSolanaPayCard();
  });

  [el.payRecipient, el.payAmount, el.payToken, el.payLabel, el.payMemo].forEach((input) => {
    input.addEventListener('input', updateSolanaPayCard);
    input.addEventListener('change', updateSolanaPayCard);
  });

  el.copyPayUriBtn.addEventListener('click', async () => {
    const uri = el.payUriOutput.value;
    if (!uri) return;
    try {
      await navigator.clipboard?.writeText(uri);
      el.copyPayUriBtn.textContent = 'Copied!';
      setTimeout(() => {
        el.copyPayUriBtn.textContent = 'Copy URI';
      }, 1500);
    } catch {
      el.payUriOutput.select();
    }
  });
}

async function bootstrap() {
  initTheme();
  renderPresetButtons();
  el.donutContainer.innerHTML = renderAllocationDonutSvg([], 0);
  el.payRecipient.value = PRESET_PUBLIC_ADDRESSES[0].address;
  wireEvents();

  await Promise.all([loadMarketsPage(1, false), loadPortfolioPrices(false)]);
}

bootstrap();
