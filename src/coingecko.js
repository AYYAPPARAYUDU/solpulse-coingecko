/**
 * @fileoverview CoinGecko Public API v3 client, market parser, TTL cache,
 * honest rate-limit fallback, and cross-rate quote simulator.
 * Strictly ₹0 / unauthenticated public endpoints only.
 */

export const COINGECKO_BASE_URL = 'https://api.coingecko.com/api/v3';
export const DEFAULT_CACHE_TTL_MS = 90_000;
export const MICRO_CAP_THRESHOLD_USD = 100_000_000;
export const LONG_TAIL_THRESHOLD_USD = 500_000_000;

const CACHE_KEY_PREFIX = 'solpulse_cg_v1_';
const memoryCache = new Map();

/**
 * Curated realistic Solana ecosystem snapshot used ONLY when CoinGecko
 * returns HTTP 429 (rate limited) or is unreachable offline, and no newer
 * localStorage snapshot exists. Always surfaced with an honest fallback badge.
 */
export const FALLBACK_SOLANA_MARKETS = [
  {
    id: 'solana',
    symbol: 'sol',
    name: 'Solana',
    image: '',
    current_price: 57.1,
    market_cap: 33917742858,
    market_cap_rank: 7,
    total_volume: 2476046957,
    price_change_percentage_24h_in_currency: -2.14,
    price_change_percentage_7d_in_currency: 6.85,
    sparkline_in_7d: { price: [53.4, 54.1, 55.2, 54.8, 56.3, 58.0, 58.3, 57.1] }
  },
  {
    id: 'usd-coin',
    symbol: 'usdc',
    name: 'USDC',
    image: '',
    current_price: 0.9998,
    market_cap: 69614576272,
    market_cap_rank: 4,
    total_volume: 12664925914,
    price_change_percentage_24h_in_currency: -0.01,
    price_change_percentage_7d_in_currency: 0.04,
    sparkline_in_7d: { price: [0.9995, 0.9997, 0.9999, 0.9996, 0.9998, 1.0, 0.9999, 0.9998] }
  },
  {
    id: 'tether',
    symbol: 'usdt',
    name: 'Tether',
    image: '',
    current_price: 0.9996,
    market_cap: 171816035129,
    market_cap_rank: 3,
    total_volume: 41859122191,
    price_change_percentage_24h_in_currency: -0.02,
    price_change_percentage_7d_in_currency: 0.06,
    sparkline_in_7d: { price: [0.9991, 0.9993, 0.9994, 0.9995, 0.9997, 0.9998, 0.9996, 0.9996] }
  },
  {
    id: 'jupiter-exchange-solana',
    symbol: 'jup',
    name: 'Jupiter',
    image: '',
    current_price: 0.1904,
    market_cap: 514000000,
    market_cap_rank: 96,
    total_volume: 48200000,
    price_change_percentage_24h_in_currency: 5.42,
    price_change_percentage_7d_in_currency: 11.8,
    sparkline_in_7d: { price: [0.170, 0.174, 0.172, 0.179, 0.183, 0.186, 0.188, 0.1904] }
  },
  {
    id: 'bonk',
    symbol: 'bonk',
    name: 'Bonk',
    image: '',
    current_price: 0.00000186,
    market_cap: 145000000,
    market_cap_rank: 210,
    total_volume: 39400000,
    price_change_percentage_24h_in_currency: 8.15,
    price_change_percentage_7d_in_currency: 16.4,
    sparkline_in_7d: { price: [0.00000159, 0.00000163, 0.00000168, 0.00000171, 0.00000175, 0.00000181, 0.00000184, 0.00000186] }
  },
  {
    id: 'dogwifcoin',
    symbol: 'wif',
    name: 'dogwifhat',
    image: '',
    current_price: 0.115,
    market_cap: 114800000,
    market_cap_rank: 240,
    total_volume: 31200000,
    price_change_percentage_24h_in_currency: -3.25,
    price_change_percentage_7d_in_currency: -7.1,
    sparkline_in_7d: { price: [0.124, 0.122, 0.120, 0.118, 0.119, 0.117, 0.116, 0.115] }
  },
  {
    id: 'pyth-network',
    symbol: 'pyth',
    name: 'Pyth Network',
    image: '',
    current_price: 0.0408,
    market_cap: 148000000,
    market_cap_rank: 205,
    total_volume: 17900000,
    price_change_percentage_24h_in_currency: 2.34,
    price_change_percentage_7d_in_currency: 5.9,
    sparkline_in_7d: { price: [0.0385, 0.0389, 0.0394, 0.0392, 0.0401, 0.0403, 0.0406, 0.0408] }
  },
  {
    id: 'jito-governance-token',
    symbol: 'jto',
    name: 'Jito',
    image: '',
    current_price: 0.1485,
    market_cap: 48200000,
    market_cap_rank: 420,
    total_volume: 11800000,
    price_change_percentage_24h_in_currency: 6.72,
    price_change_percentage_7d_in_currency: 14.2,
    sparkline_in_7d: { price: [0.130, 0.133, 0.136, 0.139, 0.141, 0.144, 0.147, 0.1485] }
  },
  {
    id: 'raydium',
    symbol: 'ray',
    name: 'Raydium',
    image: '',
    current_price: 1.15,
    market_cap: 334000000,
    market_cap_rank: 132,
    total_volume: 42100000,
    price_change_percentage_24h_in_currency: 4.18,
    price_change_percentage_7d_in_currency: 9.5,
    sparkline_in_7d: { price: [1.05, 1.07, 1.09, 1.08, 1.11, 1.13, 1.14, 1.15] }
  },
  {
    id: 'render-token',
    symbol: 'render',
    name: 'Render',
    image: '',
    current_price: 1.075,
    market_cap: 556000000,
    market_cap_rank: 88,
    total_volume: 38400000,
    price_change_percentage_24h_in_currency: -1.45,
    price_change_percentage_7d_in_currency: 3.1,
    sparkline_in_7d: { price: [1.04, 1.05, 1.07, 1.09, 1.10, 1.09, 1.08, 1.075] }
  },
  {
    id: 'orca',
    symbol: 'orca',
    name: 'Orca',
    image: '',
    current_price: 1.004,
    market_cap: 54200000,
    market_cap_rank: 390,
    total_volume: 14600000,
    price_change_percentage_24h_in_currency: 9.44,
    price_change_percentage_7d_in_currency: 18.9,
    sparkline_in_7d: { price: [0.844, 0.87, 0.89, 0.92, 0.95, 0.97, 0.99, 1.004] }
  },
  {
    id: 'msol',
    symbol: 'msol',
    name: 'Marinade Staked SOL',
    image: '',
    current_price: 81.08,
    market_cap: 295000000,
    market_cap_rank: 148,
    total_volume: 9400000,
    price_change_percentage_24h_in_currency: -1.9,
    price_change_percentage_7d_in_currency: 7.2,
    sparkline_in_7d: { price: [75.6, 76.5, 78.1, 77.9, 79.6, 81.8, 82.1, 81.08] }
  },
  {
    id: 'jito-staked-sol',
    symbol: 'jitosol',
    name: 'Jito Staked SOL',
    image: '',
    current_price: 75.08,
    market_cap: 685000000,
    market_cap_rank: 81,
    total_volume: 21500000,
    price_change_percentage_24h_in_currency: -2.02,
    price_change_percentage_7d_in_currency: 7.05,
    sparkline_in_7d: { price: [70.1, 71.2, 72.4, 72.0, 73.9, 75.8, 76.1, 75.08] }
  },
  {
    id: 'kamino',
    symbol: 'kmno',
    name: 'Kamino',
    image: '',
    current_price: 0.042,
    market_cap: 58400000,
    market_cap_rank: 372,
    total_volume: 9800000,
    price_change_percentage_24h_in_currency: 11.2,
    price_change_percentage_7d_in_currency: 22.4,
    sparkline_in_7d: { price: [0.034, 0.035, 0.036, 0.038, 0.039, 0.040, 0.041, 0.042] }
  },
  {
    id: 'drift-protocol',
    symbol: 'drift',
    name: 'Drift Protocol',
    image: '',
    current_price: 0.285,
    market_cap: 78500000,
    market_cap_rank: 315,
    total_volume: 16200000,
    price_change_percentage_24h_in_currency: 4.9,
    price_change_percentage_7d_in_currency: 12.1,
    sparkline_in_7d: { price: [0.254, 0.259, 0.265, 0.269, 0.273, 0.279, 0.281, 0.285] }
  },
  {
    id: 'tensor',
    symbol: 'tnsr',
    name: 'Tensor',
    image: '',
    current_price: 0.095,
    market_cap: 32100000,
    market_cap_rank: 520,
    total_volume: 6900000,
    price_change_percentage_24h_in_currency: -5.8,
    price_change_percentage_7d_in_currency: -11.4,
    sparkline_in_7d: { price: [0.107, 0.105, 0.103, 0.101, 0.099, 0.098, 0.096, 0.095] }
  }
];

function getSafeStorage(storage) {
  if (storage) return storage;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
    return null;
  } catch {
    return null;
  }
}

function readCacheEntry(key, storage) {
  const mem = memoryCache.get(key);
  if (mem) return mem;
  const store = getSafeStorage(storage);
  if (!store) return null;
  try {
    const raw = store.getItem(`${CACHE_KEY_PREFIX}${key}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    memoryCache.set(key, parsed);
    return parsed;
  } catch {
    return null;
  }
}

function writeCacheEntry(key, value, timestamp, storage) {
  const entry = { value, timestamp };
  memoryCache.set(key, entry);
  const store = getSafeStorage(storage);
  if (!store) return;
  try {
    store.setItem(`${CACHE_KEY_PREFIX}${key}`, JSON.stringify(entry));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

/**
 * Clears in-memory CoinGecko cache (useful in deterministic tests).
 */
export function clearCoinGeckoCache() {
  memoryCache.clear();
}

/**
 * Builds the unauthenticated CoinGecko /coins/markets URL for Solana ecosystem.
 */
export function buildSolanaMarketsUrl(page = 1, perPage = 24) {
  const params = new URLSearchParams({
    vs_currency: 'usd',
    category: 'solana-ecosystem',
    order: 'market_cap_desc',
    per_page: String(perPage),
    page: String(page),
    sparkline: 'true',
    price_change_percentage: '24h,7d'
  });
  return `${COINGECKO_BASE_URL}/coins/markets?${params.toString()}`;
}

/**
 * Builds the unauthenticated CoinGecko /simple/price URL.
 */
export function buildSimplePriceUrl(coinIds) {
  const cleanIds = [...new Set(coinIds.filter(Boolean))];
  const params = new URLSearchParams({
    ids: cleanIds.join(','),
    vs_currencies: 'usd',
    include_24hr_change: 'true'
  });
  return `${COINGECKO_BASE_URL}/simple/price?${params.toString()}`;
}

function safeNumber(value, fallback = 0) {
  const num = Number(value);
  return Number.isFinite(num) ? num : fallback;
}

/**
 * Parses raw CoinGecko /coins/markets payloads into normalized radar items.
 * @param {Array<object>} rawList
 * @returns {Array<object>}
 */
export function parseCoinGeckoMarkets(rawList) {
  if (!Array.isArray(rawList)) return [];

  return rawList
    .filter((item) => item && typeof item.id === 'string' && typeof item.symbol === 'string')
    .map((item) => {
      const price = safeNumber(item.current_price, 0);
      const marketCap = safeNumber(item.market_cap, 0);
      const volume24h = safeNumber(item.total_volume, 0);
      const change24h = safeNumber(
        item.price_change_percentage_24h_in_currency ?? item.price_change_percentage_24h,
        0
      );
      const change7d = safeNumber(
        item.price_change_percentage_7d_in_currency ?? item.price_change_percentage_7d,
        0
      );
      const rawSparkline = Array.isArray(item.sparkline_in_7d?.price)
        ? item.sparkline_in_7d.price.map(Number).filter(Number.isFinite)
        : [];
      const volToMcap = marketCap > 0 ? volume24h / marketCap : 0;

      return {
        id: item.id,
        symbol: item.symbol.toUpperCase(),
        name: item.name || item.symbol.toUpperCase(),
        image: typeof item.image === 'string' ? item.image : '',
        price,
        marketCap,
        marketCapRank: item.market_cap_rank ?? null,
        volume24h,
        change24h,
        change7d,
        sparkline: rawSparkline,
        volToMcap,
        isMicroCap: marketCap > 0 && marketCap < MICRO_CAP_THRESHOLD_USD,
        isLongTail: marketCap > 0 && marketCap < LONG_TAIL_THRESHOLD_USD
      };
    });
}

/**
 * Fetches Solana ecosystem markets from CoinGecko with TTL cache and honest
 * rate-limit / offline fallback status reporting.
 */
export async function fetchSolanaMarkets({
  page = 1,
  forceRefresh = false,
  ttlMs = DEFAULT_CACHE_TTL_MS,
  fetchImpl = globalThis.fetch,
  storage = null,
  now = () => Date.now()
} = {}) {
  const cacheKey = `markets_p${page}`;
  const currentTime = now();
  const cached = readCacheEntry(cacheKey, storage);

  if (!forceRefresh && cached && currentTime - cached.timestamp < ttlMs) {
    return {
      coins: cached.value,
      sourceStatus: cached.value?.__origin === 'fallback' ? 'fallback' : 'live',
      statusLabel: cached.value?.__origin === 'fallback'
        ? 'Cached Snapshot (Rate Limited)'
        : 'Live CoinGecko API',
      fromCache: true,
      updatedAt: cached.timestamp,
      error: null
    };
  }

  const url = buildSolanaMarketsUrl(page, 24);
  try {
    if (typeof fetchImpl !== 'function') {
      throw new Error('Fetch implementation unavailable');
    }
    const response = await fetchImpl(url, {
      headers: { Accept: 'application/json' }
    });

    if (response.status === 429) {
      throw new Error('HTTP 429: CoinGecko public rate limit reached');
    }
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: CoinGecko request failed`);
    }

    const json = await response.json();
    const parsed = parseCoinGeckoMarkets(json);
    if (!parsed.length) {
      throw new Error('CoinGecko returned an empty market list');
    }

    writeCacheEntry(cacheKey, parsed, currentTime, storage);
    return {
      coins: parsed,
      sourceStatus: 'live',
      statusLabel: 'Live CoinGecko API',
      fromCache: false,
      updatedAt: currentTime,
      error: null
    };
  } catch (err) {
    if (cached && Array.isArray(cached.value) && cached.value.length > 0) {
      return {
        coins: cached.value,
        sourceStatus: 'rate-limited',
        statusLabel: 'Cached Snapshot (Rate Limited)',
        fromCache: true,
        updatedAt: cached.timestamp,
        error: err.message
      };
    }

    const fallbackParsed = parseCoinGeckoMarkets(FALLBACK_SOLANA_MARKETS);
    return {
      coins: fallbackParsed,
      sourceStatus: 'rate-limited',
      statusLabel: 'Cached Snapshot (Rate Limited)',
      fromCache: false,
      updatedAt: currentTime,
      error: err.message
    };
  }
}

/**
 * Fetches simple USD prices for a set of CoinGecko IDs with fallback support.
 */
export async function fetchSimplePrices(
  coinIds,
  {
    forceRefresh = false,
    ttlMs = DEFAULT_CACHE_TTL_MS,
    fetchImpl = globalThis.fetch,
    storage = null,
    now = () => Date.now()
  } = {}
) {
  const cleanIds = [...new Set(coinIds.filter(Boolean))].sort();
  const cacheKey = `simple_${cleanIds.join('_')}`;
  const currentTime = now();
  const cached = readCacheEntry(cacheKey, storage);

  if (!forceRefresh && cached && currentTime - cached.timestamp < ttlMs) {
    return {
      prices: cached.value,
      sourceStatus: 'live',
      statusLabel: 'Live CoinGecko API',
      fromCache: true,
      updatedAt: cached.timestamp,
      error: null
    };
  }

  try {
    if (typeof fetchImpl !== 'function') {
      throw new Error('Fetch implementation unavailable');
    }
    const response = await fetchImpl(buildSimplePriceUrl(cleanIds), {
      headers: { Accept: 'application/json' }
    });
    if (response.status === 429) {
      throw new Error('HTTP 429: CoinGecko public rate limit reached');
    }
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: CoinGecko simple/price failed`);
    }
    const raw = await response.json();
    const prices = {};
    for (const id of cleanIds) {
      const entry = raw?.[id];
      if (entry && Number.isFinite(Number(entry.usd))) {
        prices[id] = {
          usd: Number(entry.usd),
          usd_24h_change: Number.isFinite(Number(entry.usd_24h_change))
            ? Number(entry.usd_24h_change)
            : 0
        };
      }
    }
    writeCacheEntry(cacheKey, prices, currentTime, storage);
    return {
      prices,
      sourceStatus: 'live',
      statusLabel: 'Live CoinGecko API',
      fromCache: false,
      updatedAt: currentTime,
      error: null
    };
  } catch (err) {
    if (cached && cached.value && Object.keys(cached.value).length > 0) {
      return {
        prices: cached.value,
        sourceStatus: 'rate-limited',
        statusLabel: 'Cached Snapshot (Rate Limited)',
        fromCache: true,
        updatedAt: cached.timestamp,
        error: err.message
      };
    }

    const fallbackPrices = {};
    for (const item of FALLBACK_SOLANA_MARKETS) {
      fallbackPrices[item.id] = {
        usd: item.current_price,
        usd_24h_change: item.price_change_percentage_24h_in_currency
      };
    }
    return {
      prices: fallbackPrices,
      sourceStatus: 'rate-limited',
      statusLabel: 'Cached Snapshot (Rate Limited)',
      fromCache: false,
      updatedAt: currentTime,
      error: err.message
    };
  }
}

/**
 * Pure simulated cross-rate swap quote calculator using CoinGecko USD spot rates.
 * Clearly labeled simulation — no routing or on-chain signing is performed.
 */
export function calculateCrossRateQuote({
  fromSymbol,
  toSymbol,
  amount,
  pricesBySymbol,
  simulatedSpreadPct = 0.25
}) {
  const cleanAmount = Number(amount);
  const fromKey = String(fromSymbol || '').toUpperCase();
  const toKey = String(toSymbol || '').toUpperCase();
  const fromUsd = Number(pricesBySymbol?.[fromKey]);
  const toUsd = Number(pricesBySymbol?.[toKey]);

  if (!Number.isFinite(cleanAmount) || cleanAmount <= 0) {
    return { ok: false, error: 'Enter an input amount greater than 0.' };
  }
  if (!Number.isFinite(fromUsd) || fromUsd <= 0 || !Number.isFinite(toUsd) || toUsd <= 0) {
    return { ok: false, error: 'Price feed unavailable for selected token pair.' };
  }

  const usdValue = cleanAmount * fromUsd;
  const grossOutput = usdValue / toUsd;
  const netFactor = Math.max(0, 1 - simulatedSpreadPct / 100);
  const estimatedOutput = grossOutput * netFactor;
  const spotRate = fromUsd / toUsd;

  return {
    ok: true,
    isSimulation: true,
    fromSymbol: fromKey,
    toSymbol: toKey,
    inputAmount: cleanAmount,
    usdValue,
    spotRate,
    grossOutput,
    estimatedOutput,
    simulatedSpreadPct,
    error: null
  };
}
