/**
 * @fileoverview Read-only Solana Pay URI generator and unsigned Blink Action
 * preview builder. Zero custody, zero private keys, zero transaction signing.
 */

import { isValidSolanaAddress, SOL_NATIVE_MINT } from './solana.js';

/**
 * Generates an unsigned Solana Pay transfer request URI (`solana:<recipient>?...`).
 * @param {object} params
 * @returns {{ ok: boolean, uri: string, isUnsigned: boolean, error: string|null }}
 */
export function buildSolanaPayUri({
  recipient,
  amount,
  splTokenMint = '',
  label = '',
  message = '',
  memo = ''
} = {}) {
  const cleanRecipient = typeof recipient === 'string' ? recipient.trim() : '';
  if (!isValidSolanaAddress(cleanRecipient)) {
    return {
      ok: false,
      uri: '',
      isUnsigned: true,
      error: 'Valid Solana recipient address (32-44 Base58 chars) is required.'
    };
  }

  const query = new URLSearchParams();

  if (amount !== undefined && amount !== null && String(amount).trim() !== '') {
    const numAmount = Number(amount);
    if (!Number.isFinite(numAmount) || numAmount <= 0) {
      return {
        ok: false,
        uri: '',
        isUnsigned: true,
        error: 'Amount must be a positive number.'
      };
    }
    query.set('amount', String(numAmount));
  }

  const cleanMint = typeof splTokenMint === 'string' ? splTokenMint.trim() : '';
  if (cleanMint && cleanMint !== SOL_NATIVE_MINT) {
    if (!isValidSolanaAddress(cleanMint)) {
      return {
        ok: false,
        uri: '',
        isUnsigned: true,
        error: 'SPL token mint must be a valid Solana address.'
      };
    }
    query.set('spl-token', cleanMint);
  }

  if (typeof label === 'string' && label.trim()) {
    query.set('label', label.trim());
  }
  if (typeof message === 'string' && message.trim()) {
    query.set('message', message.trim());
  }
  if (typeof memo === 'string' && memo.trim()) {
    query.set('memo', memo.trim());
  }

  const qs = query.toString();
  const uri = qs ? `solana:${cleanRecipient}?${qs}` : `solana:${cleanRecipient}`;

  return {
    ok: true,
    uri,
    isUnsigned: true,
    error: null
  };
}

/**
 * Generates a read-only Solana Blink / Action spec preview object (unsigned metadata only).
 */
export function buildBlinkActionPreview({
  recipient,
  amount,
  symbol = 'SOL',
  label = 'SolPulse Pay Card',
  usdEstimate = null
} = {}) {
  const cleanRecipient = typeof recipient === 'string' ? recipient.trim() : '';
  const safeAmount = Number(amount) > 0 ? Number(amount) : 1;
  const safeSymbol = String(symbol || 'SOL').toUpperCase();
  const usdSuffix = Number.isFinite(usdEstimate) && usdEstimate > 0
    ? ` (~$${usdEstimate.toFixed(2)} USD via CoinGecko)`
    : '';

  return {
    type: 'action',
    unsignedReadOnly: true,
    title: label.trim() || 'SolPulse Pay Card',
    description: `Read-only Solana Pay request for ${safeAmount} ${safeSymbol}${usdSuffix} to ${cleanRecipient.slice(0, 6)}...${cleanRecipient.slice(-4)}`,
    label: `Send ${safeAmount} ${safeSymbol}`,
    links: {
      actions: [
        {
          label: `Send ${safeAmount} ${safeSymbol}`,
          href: `/api/actions/pay?recipient=${encodeURIComponent(cleanRecipient)}&amount=${encodeURIComponent(String(safeAmount))}&symbol=${encodeURIComponent(safeSymbol)}`
        }
      ]
    }
  };
}
