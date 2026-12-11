import test from 'node:test';
import assert from 'node:assert/strict';

import {
  calculateCrossRateQuote,
  clearCoinGeckoCache,
  fetchSimplePrices,
  fetchSolanaMarkets,
  parseCoinGeckoMarkets
} from '../src/coingecko.js';
import {
  fetchWalletHoldings,
  isValidSolanaAddress,
  SOL_NATIVE_MINT,
  valuatePortfolio
} from '../src/solana.js';
import { buildBlinkActionPreview, buildSolanaPayUri } from '../src/solana-pay.js';
import {
  renderAllocationDonutSvg,
  renderQrMatrixSvg,
  renderSparklineSvg
} from '../src/svg-charts.js';

test('parseCoinGeckoMarkets normalizes fields, computes volToMcap, and classifies long-tail caps', () => {
  const parsed = parseCoinGeckoMarkets([
    {
      id: 'orca',
      symbol: 'orca',
      name: 'Orca',
      current_price: 1.0,
      market_cap: 50_000_000,
      market_cap_rank: 390,
      total_volume: 10_000_000,
      price_change_percentage_24h_in_currency: 9.5,
      price_change_percentage_7d_in_currency: 18.2,
      sparkline_in_7d: { price: [0.85, 0.9, 1.0] }
    },
    {
      id: 'solana',
      symbol: 'sol',
      name: 'Solana',
      current_price: 60,
      market_cap: 30_000_000_000,
      total_volume: 3_000_000_000,
      price_change_percentage_24h_in_currency: -2.0,
      price_change_percentage_7d_in_currency: 5.0,
      sparkline_in_7d: { price: [57, 58, 60] }
    },
    null
  ]);

  assert.equal(parsed.length, 2);
  assert.equal(parsed[0].symbol, 'ORCA');
  assert.equal(parsed[0].volToMcap, 0.2);
  assert.equal(parsed[0].isMicroCap, true);
  assert.equal(parsed[0].isLongTail, true);

  assert.equal(parsed[1].symbol, 'SOL');
  assert.equal(parsed[1].isMicroCap, false);
  assert.equal(parsed[1].isLongTail, false);
});

test('fetchSolanaMarkets reports live status on 200, respects TTL cache, and never fakes live status on 429', async () => {
  clearCoinGeckoCache();
  let calls = 0;

  const liveFetch = async () => {
    calls += 1;
    return {
      ok: true,
      status: 200,
      json: async () => [
        {
          id: 'solana',
          symbol: 'sol',
          name: 'Solana',
          current_price: 58.2,
          market_cap: 34_000_000_000,
          total_volume: 2_000_000_000,
          price_change_percentage_24h_in_currency: 3.1,
          price_change_percentage_7d_in_currency: 8.4,
          sparkline_in_7d: { price: [54, 56, 58.2] }
        }
      ]
    };
  };

  const first = await fetchSolanaMarkets({ page: 1, fetchImpl: liveFetch, now: () => 1000 });
  assert.equal(first.sourceStatus, 'live');
  assert.equal(first.statusLabel, 'Live CoinGecko API');
  assert.equal(first.fromCache, false);
  assert.equal(calls, 1);

  const cachedHit = await fetchSolanaMarkets({ page: 1, fetchImpl: liveFetch, now: () => 5000 });
  assert.equal(cachedHit.sourceStatus, 'live');
  assert.equal(cachedHit.fromCache, true);
  assert.equal(calls, 1);

  clearCoinGeckoCache();
  const rateLimitedFetch = async () => ({ ok: false, status: 429, json: async () => ({}) });
  const fallback = await fetchSolanaMarkets({ page: 1, fetchImpl: rateLimitedFetch, now: () => 10_000 });
  assert.equal(fallback.sourceStatus, 'rate-limited');
  assert.equal(fallback.statusLabel, 'Cached Snapshot (Rate Limited)');
  assert.ok(fallback.coins.length >= 10);
});

test('fetchSimplePrices returns fallback prices with honest rate-limited label on network failure', async () => {
  clearCoinGeckoCache();
  const failingFetch = async () => {
    throw new Error('Network offline');
  };

  const res = await fetchSimplePrices(['solana', 'usd-coin'], { fetchImpl: failingFetch });
  assert.equal(res.sourceStatus, 'rate-limited');
  assert.equal(res.statusLabel, 'Cached Snapshot (Rate Limited)');
  assert.ok(res.prices.solana.usd > 0);
  assert.ok(res.prices['usd-coin'].usd > 0);
});

test('SVG chart generators produce valid accessible SVGs and handle edge cases', () => {
  const emptySpark = renderSparklineSvg([], { label: 'Empty <test>' });
  assert.match(emptySpark, /^<svg /);
  assert.match(emptySpark, /Empty &lt;test&gt;/);
  assert.match(emptySpark, /stroke-dasharray/);

  const longSeries = Array.from({ length: 168 }, (_, i) => 10 + Math.sin(i / 5));
  const fullSpark = renderSparklineSvg(longSeries, { label: 'SOL 7d' });
  assert.match(fullSpark, /<polyline /);
  assert.match(fullSpark, /<circle /);

  const emptyDonut = renderAllocationDonutSvg([], 0);
  assert.match(emptyDonut, /\$0\.00/);

  const donut = renderAllocationDonutSvg(
    [
      { symbol: 'SOL', usdValue: 600, sharePct: 60, color: '#9945FF' },
      { symbol: 'USDC', usdValue: 400, sharePct: 40, color: '#2775CA' }
    ],
    1000
  );
  assert.match(donut, /\$1\.00K/);
  assert.match(donut, /2 assets/);

  const qr1 = renderQrMatrixSvg('solana:2ojv9BAiHUrvsm9gxDe7fJSzbNZSJcxZvf8dqmWGHG8S?amount=1');
  const qr2 = renderQrMatrixSvg('solana:2ojv9BAiHUrvsm9gxDe7fJSzbNZSJcxZvf8dqmWGHG8S?amount=2');
  assert.match(qr1, /^<svg /);
  assert.notEqual(qr1, qr2);
});

test('isValidSolanaAddress validates Base58 format strictly', () => {
  assert.equal(isValidSolanaAddress('2ojv9BAiHUrvsm9gxDe7fJSzbNZSJcxZvf8dqmWGHG8S'), true);
  assert.equal(isValidSolanaAddress('  EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v  '), true);
  assert.equal(isValidSolanaAddress('0x742d35Cc6634C0532925a3b844Bc454e4438f44e'), false);
  assert.equal(isValidSolanaAddress('short'), false);
  assert.equal(isValidSolanaAddress('O0IlInvalidBase58Chars1111111111111111111111'), false);
  assert.equal(isValidSolanaAddress(null), false);
});

test('valuatePortfolio computes USD totals, shares, and HHI concentration risk score', () => {
  const prices = {
    solana: { usd: 100, usd_24h_change: 2.5 },
    'usd-coin': { usd: 1, usd_24h_change: 0.0 },
    bonk: { usd: 0.00001, usd_24h_change: 10.0 }
  };

  // Single asset -> score 100
  const single = valuatePortfolio(
    [{ symbol: 'SOL', coingeckoId: 'solana', amount: 5, color: '#9945FF' }],
    prices
  );
  assert.equal(single.totalUsd, 500);
  assert.equal(single.concentrationScore, 100);
  assert.equal(single.riskLabel, 'High Concentration');

  // Equal 50/50 split -> HHI = 0.5^2 + 0.5^2 = 0.5 -> score 50
  const balanced = valuatePortfolio(
    [
      { symbol: 'SOL', coingeckoId: 'solana', amount: 5, color: '#9945FF' },
      { symbol: 'USDC', coingeckoId: 'usd-coin', amount: 500, color: '#2775CA' }
    ],
    prices
  );
  assert.equal(balanced.totalUsd, 1000);
  assert.equal(balanced.concentrationScore, 50);
  assert.equal(balanced.riskLabel, 'Concentrated');
  assert.equal(balanced.items[0].sharePct, 50);

  // Empty holdings
  const empty = valuatePortfolio([], prices);
  assert.equal(empty.totalUsd, 0);
  assert.equal(empty.concentrationScore, 0);
});

test('fetchWalletHoldings falls back to secondary RPC cleanly and parses SPL accounts', async () => {
  const endpoints = [
    { url: 'https://primary.invalid', label: 'Primary RPC', isFallback: false },
    { url: 'https://fallback.valid', label: 'Fallback RPC', isFallback: true }
  ];

  const mockFetch = async (url, init) => {
    if (url.includes('primary.invalid')) {
      throw new Error('Primary RPC 429');
    }
    const body = JSON.parse(init.body);
    if (body.method === 'getBalance') {
      return {
        ok: true,
        json: async () => ({ jsonrpc: '2.0', id: body.id, result: { value: 2_500_000_000 } })
      };
    }
    if (body.method === 'getTokenAccountsByOwner') {
      return {
        ok: true,
        json: async () => ({
          jsonrpc: '2.0',
          id: body.id,
          result: {
            value: [
              {
                account: {
                  data: {
                    parsed: {
                      info: {
                        mint: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
                        tokenAmount: { uiAmount: 125.5 }
                      }
                    }
                  }
                }
              },
              {
                account: {
                  data: {
                    parsed: {
                      info: {
                        mint: 'UnmappedMint1111111111111111111111111111111',
                        tokenAmount: { uiAmount: 42 }
                      }
                    }
                  }
                }
              }
            ]
          }
        })
      };
    }
    throw new Error('Unexpected RPC method');
  };

  const res = await fetchWalletHoldings('2ojv9BAiHUrvsm9gxDe7fJSzbNZSJcxZvf8dqmWGHG8S', {
    endpoints,
    fetchImpl: mockFetch
  });

  assert.equal(res.isFallbackRpc, true);
  assert.equal(res.rpcLabel, 'Fallback RPC');
  assert.equal(res.solBalance, 2.5);
  assert.equal(res.holdings.length, 2);
  assert.equal(res.unmappedTokenCount, 1);

  await assert.rejects(
    () => fetchWalletHoldings('invalid-address', { endpoints, fetchImpl: mockFetch }),
    /Invalid Solana address/
  );
});

test('buildSolanaPayUri and buildBlinkActionPreview generate valid unsigned URIs and reject bad inputs', () => {
  const recipient = '2ojv9BAiHUrvsm9gxDe7fJSzbNZSJcxZvf8dqmWGHG8S';
  const usdcMint = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';

  const solRes = buildSolanaPayUri({
    recipient,
    amount: 1.5,
    splTokenMint: SOL_NATIVE_MINT,
    label: 'SolPulse Coffee',
    memo: 'GM Solana'
  });
  assert.equal(solRes.ok, true);
  assert.equal(solRes.isUnsigned, true);
  assert.ok(solRes.uri.startsWith(`solana:${recipient}?`));
  assert.ok(!solRes.uri.includes('spl-token='));
  assert.ok(solRes.uri.includes('amount=1.5'));

  const splRes = buildSolanaPayUri({
    recipient,
    amount: 25,
    splTokenMint: usdcMint,
    label: 'SolPulse Tip'
  });
  assert.equal(splRes.ok, true);
  assert.ok(splRes.uri.includes(`spl-token=${usdcMint}`));

  const badRecipient = buildSolanaPayUri({ recipient: 'not-a-pubkey', amount: 1 });
  assert.equal(badRecipient.ok, false);

  const badAmount = buildSolanaPayUri({ recipient, amount: -5 });
  assert.equal(badAmount.ok, false);

  const blink = buildBlinkActionPreview({ recipient, amount: 2, symbol: 'SOL', usdEstimate: 120 });
  assert.equal(blink.type, 'action');
  assert.equal(blink.unsignedReadOnly, true);
  assert.equal(blink.links.actions.length, 1);
});

test('calculateCrossRateQuote accurately simulates token swaps from CoinGecko spot prices', () => {
  const pricesBySymbol = { SOL: 100, USDC: 1, BONK: 0.000002 };

  const quote = calculateCrossRateQuote({
    fromSymbol: 'SOL',
    toSymbol: 'USDC',
    amount: 2,
    pricesBySymbol,
    simulatedSpreadPct: 0.25
  });

  assert.equal(quote.ok, true);
  assert.equal(quote.isSimulation, true);
  assert.equal(quote.usdValue, 200);
  assert.equal(quote.grossOutput, 200);
  assert.equal(quote.estimatedOutput, 199.5);

  const badQuote = calculateCrossRateQuote({
    fromSymbol: 'SOL',
    toSymbol: 'USDC',
    amount: 0,
    pricesBySymbol
  });
  assert.equal(badQuote.ok, false);
});
