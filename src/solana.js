/**
 * @fileoverview Read-only Solana Mainnet JSON-RPC client, Base58 address validator,
 * SPL token mint registry, and USD portfolio valuator + concentration scorer.
 * Zero private keys, zero transaction signing, ₹0 public RPC endpoints only.
 */

export const TOKEN_PROGRAM_ID = 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA';
export const LAMPORTS_PER_SOL = 1_000_000_000;
export const SOL_NATIVE_MINT = 'So11111111111111111111111111111111111111112';

export const SOLANA_RPC_ENDPOINTS = [
  {
    url: 'https://api.mainnet-beta.solana.com',
    label: 'Solana Mainnet RPC',
    isFallback: false
  },
  {
    url: 'https://solana-rpc.publicnode.com',
    label: 'PublicNode Fallback RPC',
    isFallback: true
  }
];

/**
 * Verified Solana Mainnet SPL Token Mints mapped to CoinGecko IDs.
 */
export const SPL_TOKEN_MINT_MAP = {
  [SOL_NATIVE_MINT]: {
    mint: SOL_NATIVE_MINT,
    symbol: 'SOL',
    name: 'Solana',
    coingeckoId: 'solana',
    color: '#9945FF'
  },
  EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v: {
    mint: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
    symbol: 'USDC',
    name: 'USD Coin',
    coingeckoId: 'usd-coin',
    color: '#2775CA'
  },
  Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB: {
    mint: 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB',
    symbol: 'USDT',
    name: 'Tether USD',
    coingeckoId: 'tether',
    color: '#26A17B'
  },
  JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN: {
    mint: 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN',
    symbol: 'JUP',
    name: 'Jupiter',
    coingeckoId: 'jupiter-exchange-solana',
    color: '#19FB9B'
  },
  DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263: {
    mint: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263',
    symbol: 'BONK',
    name: 'Bonk',
    coingeckoId: 'bonk',
    color: '#F59E0B'
  },
  EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm: {
    mint: 'EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm',
    symbol: 'WIF',
    name: 'dogwifhat',
    coingeckoId: 'dogwifcoin',
    color: '#EC4899'
  },
  HZ1JovNiVvGrGNiiYvEozEVgZ58xaU3RKwX8eACQBCt3: {
    mint: 'HZ1JovNiVvGrGNiiYvEozEVgZ58xaU3RKwX8eACQBCt3',
    symbol: 'PYTH',
    name: 'Pyth Network',
    coingeckoId: 'pyth-network',
    color: '#8B5CF6'
  },
  jtojtomepa8beP8AuQc6eXt5FriJwfFMwQx2v2f9mCL: {
    mint: 'jtojtomepa8beP8AuQc6eXt5FriJwfFMwQx2v2f9mCL',
    symbol: 'JTO',
    name: 'Jito',
    coingeckoId: 'jito-governance-token',
    color: '#14B8A6'
  },
  '4k3Dyjzvzp8eMZWUXbBCjEvwSkkk59S5iCNLY3QrkX6R': {
    mint: '4k3Dyjzvzp8eMZWUXbBCjEvwSkkk59S5iCNLY3QrkX6R',
    symbol: 'RAY',
    name: 'Raydium',
    coingeckoId: 'raydium',
    color: '#3B82F6'
  },
  rndrizKT3MK1iimdxRdWabcF7Zg7AR5T4nud4EkHBof: {
    mint: 'rndrizKT3MK1iimdxRdWabcF7Zg7AR5T4nud4EkHBof',
    symbol: 'RENDER',
    name: 'Render',
    coingeckoId: 'render-token',
    color: '#EF4444'
  },
  orcaEKTdK7LKz57vaAYr9QeNsVEPfiu6QeMU1kektZE: {
    mint: 'orcaEKTdK7LKz57vaAYr9QeNsVEPfiu6QeMU1kektZE',
    symbol: 'ORCA',
    name: 'Orca',
    coingeckoId: 'orca',
    color: '#FBBF24'
  },
  mSoLzYCxHdYgdzU16g5QSh3i5K3z3KZK7ytfqcJm7So: {
    mint: 'mSoLzYCxHdYgdzU16g5QSh3i5K3z3KZK7ytfqcJm7So',
    symbol: 'MSOL',
    name: 'Marinade Staked SOL',
    coingeckoId: 'msol',
    color: '#06B6D4'
  },
  J1toso1uCk3RLmjorhTtrVwY9HJ7X8V9yYac6Y7kGCPn: {
    mint: 'J1toso1uCk3RLmjorhTtrVwY9HJ7X8V9yYac6Y7kGCPn',
    symbol: 'JITOSOL',
    name: 'Jito Staked SOL',
    coingeckoId: 'jito-staked-sol',
    color: '#10B981'
  }
};

export const PORTFOLIO_COINGECKO_IDS = [
  ...new Set(Object.values(SPL_TOKEN_MINT_MAP).map((t) => t.coingeckoId))
];

/**
 * Well-known public Solana ecosystem addresses for instant 1-click read-only demos.
 */
export const PRESET_PUBLIC_ADDRESSES = [
  {
    label: 'Ecosystem Multi-Token',
    address: '2ojv9BAiHUrvsm9gxDe7fJSzbNZSJcxZvf8dqmWGHG8S',
    note: 'Public address holding SOL, RAY, USDC, USDT'
  },
  {
    label: 'Toly Public Wallet',
    address: '86xCnPeV69n6t3DnyGvkKobf9FdN2H9oiVDdaMpo2MMY',
    note: 'Public Solana co-founder address (SOL, BONK, USDC)'
  },
  {
    label: 'Solana Active Vault',
    address: 'G2YxRa6wt1qePMwfJzdXZG62ej4qaTC7YURzuh2Lwd3t',
    note: 'Public ecosystem address (SOL, USDC)'
  }
];

const BASE58_REGEX = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

/**
 * Validates Solana Base58 public key format.
 * @param {string} address
 * @returns {boolean}
 */
export function isValidSolanaAddress(address) {
  if (typeof address !== 'string') return false;
  const trimmed = address.trim();
  return BASE58_REGEX.test(trimmed);
}

/**
 * Executes a single JSON-RPC call against a Solana endpoint.
 */
async function callSolanaRpc(endpointUrl, method, params, fetchImpl) {
  const response = await fetchImpl(endpointUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: `${method}_${Date.now()}`,
      method,
      params
    })
  });

  if (!response.ok) {
    throw new Error(`RPC HTTP ${response.status}`);
  }
  const payload = await response.json();
  if (payload?.error) {
    throw new Error(payload.error.message || 'Solana RPC returned an error');
  }
  return payload.result;
}

/**
 * Queries live SOL balance and SPL Token accounts (read-only) with fallback RPC support.
 */
function defaultBrowserEndpoints() {
  if (typeof window !== 'undefined' && /^https?:$/.test(window.location?.protocol || '')) {
    return [
      {
        url: '/api/solana-rpc',
        label: 'Solana Mainnet RPC',
        isFallback: false
      },
      ...SOLANA_RPC_ENDPOINTS
    ];
  }
  return SOLANA_RPC_ENDPOINTS;
}

export async function fetchWalletHoldings(
  address,
  { endpoints = defaultBrowserEndpoints(), fetchImpl = globalThis.fetch } = {}
) {
  const cleanAddress = typeof address === 'string' ? address.trim() : '';
  if (!isValidSolanaAddress(cleanAddress)) {
    throw new Error('Invalid Solana address. Must be a 32-44 character Base58 public key.');
  }
  if (typeof fetchImpl !== 'function') {
    throw new Error('Fetch implementation unavailable');
  }

  let lastError = null;

  for (const endpoint of endpoints) {
    try {
      const [balanceRes, tokenAccountsRes] = await Promise.all([
        callSolanaRpc(endpoint.url, 'getBalance', [cleanAddress, { commitment: 'confirmed' }], fetchImpl),
        callSolanaRpc(
          endpoint.url,
          'getTokenAccountsByOwner',
          [
            cleanAddress,
            { programId: TOKEN_PROGRAM_ID },
            { encoding: 'jsonParsed', commitment: 'confirmed' }
          ],
          fetchImpl
        )
      ]);

      const lamports = Number(balanceRes?.value ?? 0);
      const solBalance = Number.isFinite(lamports) ? lamports / LAMPORTS_PER_SOL : 0;

      const holdingsMap = new Map();
      if (solBalance > 0) {
        const solMeta = SPL_TOKEN_MINT_MAP[SOL_NATIVE_MINT];
        holdingsMap.set(SOL_NATIVE_MINT, {
          ...solMeta,
          amount: solBalance,
          isNative: true
        });
      }

      const rawAccounts = Array.isArray(tokenAccountsRes?.value) ? tokenAccountsRes.value : [];
      let unmappedTokenCount = 0;

      for (const acc of rawAccounts) {
        const info = acc?.account?.data?.parsed?.info;
        const mint = info?.mint;
        const uiAmount = Number(info?.tokenAmount?.uiAmount ?? 0);
        if (!mint || !Number.isFinite(uiAmount) || uiAmount <= 0) continue;

        const mapped = SPL_TOKEN_MINT_MAP[mint];
        if (!mapped) {
          unmappedTokenCount += 1;
          continue;
        }

        const existing = holdingsMap.get(mint);
        if (existing) {
          existing.amount += uiAmount;
        } else {
          holdingsMap.set(mint, {
            ...mapped,
            amount: uiAmount,
            isNative: false
          });
        }
      }

      return {
        address: cleanAddress,
        rpcEndpoint: endpoint.url,
        rpcLabel: endpoint.label,
        isFallbackRpc: Boolean(endpoint.isFallback),
        solBalance,
        holdings: Array.from(holdingsMap.values()),
        unmappedTokenCount,
        totalTokenAccounts: rawAccounts.length
      };
    } catch (err) {
      lastError = err;
    }
  }

  throw new Error(`All Solana RPC endpoints failed (${lastError?.message || 'Unknown error'})`);
}

/**
 * Values wallet holdings in USD using CoinGecko spot prices and computes
 * Herfindahl-Hirschman Index (HHI) concentration risk score (0-100).
 */
export function valuatePortfolio(holdings, pricesByCoinId) {
  if (!Array.isArray(holdings) || holdings.length === 0) {
    return {
      totalUsd: 0,
      items: [],
      concentrationScore: 0,
      riskLabel: 'No Valued Assets',
      riskLevel: 'neutral'
    };
  }

  const enriched = holdings
    .map((holding) => {
      const priceEntry = pricesByCoinId?.[holding.coingeckoId];
      const unitPriceUsd = Number(
        typeof priceEntry === 'object' && priceEntry !== null ? priceEntry.usd : priceEntry
      );
      const change24h = Number(
        typeof priceEntry === 'object' && priceEntry !== null ? priceEntry.usd_24h_change : 0
      );
      const safeAmount = Number(holding.amount);
      const safePrice = Number.isFinite(unitPriceUsd) && unitPriceUsd > 0 ? unitPriceUsd : 0;
      const usdValue = Number.isFinite(safeAmount) && safeAmount > 0 ? safeAmount * safePrice : 0;

      return {
        ...holding,
        amount: Number.isFinite(safeAmount) ? safeAmount : 0,
        unitPriceUsd: safePrice,
        change24h: Number.isFinite(change24h) ? change24h : 0,
        usdValue
      };
    })
    .filter((item) => item.amount > 0);

  const totalUsd = enriched.reduce((sum, item) => sum + item.usdValue, 0);

  const items = enriched
    .map((item) => ({
      ...item,
      sharePct: totalUsd > 0 ? (item.usdValue / totalUsd) * 100 : 0
    }))
    .sort((a, b) => b.usdValue - a.usdValue);

  if (totalUsd <= 0) {
    return {
      totalUsd: 0,
      items,
      concentrationScore: 0,
      riskLabel: 'No Valued Assets',
      riskLevel: 'neutral'
    };
  }

  // HHI concentration score scaled 0-100
  const hhi = items.reduce((sum, item) => {
    const share = item.usdValue / totalUsd;
    return sum + share * share;
  }, 0);
  const concentrationScore = Math.min(100, Math.max(0, Math.round(hhi * 100)));

  let riskLabel = 'Well Diversified';
  let riskLevel = 'low';
  if (concentrationScore >= 75) {
    riskLabel = 'High Concentration';
    riskLevel = 'high';
  } else if (concentrationScore >= 50) {
    riskLabel = 'Concentrated';
    riskLevel = 'elevated';
  } else if (concentrationScore >= 30) {
    riskLabel = 'Moderate';
    riskLevel = 'moderate';
  }

  return {
    totalUsd,
    items,
    concentrationScore,
    riskLabel,
    riskLevel
  };
}
