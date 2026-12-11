/**
 * @fileoverview Zero-dependency SVG chart generators for 7-day sparklines,
 * portfolio allocation donuts, and deterministic Solana Pay QR-style SVG cards.
 */

function escapeXml(text) {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function formatCompactUsd(value) {
  const num = Number(value);
  if (!Number.isFinite(num) || num === 0) return '$0.00';
  if (num >= 1_000_000_000) return `$${(num / 1_000_000_000).toFixed(2)}B`;
  if (num >= 1_000_000) return `$${(num / 1_000_000).toFixed(2)}M`;
  if (num >= 1_000) return `$${(num / 1_000).toFixed(2)}K`;
  if (num >= 1) return `$${num.toFixed(2)}`;
  if (num >= 0.0001) return `$${num.toFixed(4)}`;
  return `$${num.toExponential(2)}`;
}

/**
 * Generates an inline 7-day price sparkline SVG string.
 */
export function renderSparklineSvg(
  prices,
  {
    width = 132,
    height = 38,
    strokeWidth = 2,
    label = '7-day price trend',
    positiveColor = '#10b981',
    negativeColor = '#f43f5e'
  } = {}
) {
  const clean = Array.isArray(prices) ? prices.map(Number).filter(Number.isFinite) : [];
  const safeTitle = escapeXml(label);

  if (clean.length < 2) {
    const midY = (height / 2).toFixed(1);
    return `<svg class="sparkline-svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="${safeTitle}"><title>${safeTitle}</title><line x1="2" y1="${midY}" x2="${width - 2}" y2="${midY}" stroke="currentColor" stroke-opacity="0.3" stroke-width="1.5" stroke-dasharray="3 3" /></svg>`;
  }

  // Downsample long 168-pt arrays to <= 42 crisp points preserving first & last
  const maxPoints = 42;
  let sampled = clean;
  if (clean.length > maxPoints) {
    sampled = [];
    const step = (clean.length - 1) / (maxPoints - 1);
    for (let i = 0; i < maxPoints; i += 1) {
      sampled.push(clean[Math.round(i * step)]);
    }
  }

  const min = Math.min(...sampled);
  const max = Math.max(...sampled);
  const range = max - min;
  const padX = 2;
  const padY = 4;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;

  const isUp = sampled[sampled.length - 1] >= sampled[0];
  const stroke = isUp ? positiveColor : negativeColor;
  const gradId = `sp_${hashString(`${sampled[0]}_${sampled[sampled.length - 1]}_${sampled.length}`)}`;

  const points = sampled.map((val, idx) => {
    const x = padX + (idx / (sampled.length - 1)) * innerW;
    const normY = range === 0 ? 0.5 : (val - min) / range;
    const y = padY + (1 - normY) * innerH;
    return [Number(x.toFixed(2)), Number(y.toFixed(2))];
  });

  const polylinePts = points.map(([x, y]) => `${x},${y}`).join(' ');
  const areaPath = `M ${points[0][0]},${height - padY} L ${points.map(([x, y]) => `${x},${y}`).join(' L ')} L ${points[points.length - 1][0]},${height - padY} Z`;
  const lastPt = points[points.length - 1];

  return `<svg class="sparkline-svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="${safeTitle}"><title>${safeTitle}</title><defs><linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${stroke}" stop-opacity="0.28" /><stop offset="100%" stop-color="${stroke}" stop-opacity="0.0" /></linearGradient></defs><path d="${areaPath}" fill="url(#${gradId})" /><polyline fill="none" stroke="${stroke}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round" points="${polylinePts}" /><circle cx="${lastPt[0]}" cy="${lastPt[1]}" r="2.3" fill="${stroke}" /></svg>`;
}

/**
 * Generates an accessible SVG Allocation Donut chart for valued wallet holdings.
 */
export function renderAllocationDonutSvg(
  items,
  totalUsd,
  { size = 220, strokeWidth = 28 } = {}
) {
  const cx = size / 2;
  const cy = size / 2;
  const radius = (size - strokeWidth) / 2 - 4;
  const circumference = 2 * Math.PI * radius;

  const activeItems = Array.isArray(items)
    ? items.filter((item) => Number(item.usdValue) > 0 && Number(item.sharePct) > 0)
    : [];

  if (!activeItems.length || !Number.isFinite(totalUsd) || totalUsd <= 0) {
    return `<svg class="donut-svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="Empty portfolio allocation chart"><title>Portfolio Allocation</title><circle cx="${cx}" cy="${cy}" r="${radius}" fill="none" stroke="currentColor" stroke-opacity="0.14" stroke-width="${strokeWidth}" /><text x="${cx}" y="${cy - 4}" text-anchor="middle" class="donut-total">$0.00</text><text x="${cx}" y="${cy + 16}" text-anchor="middle" class="donut-sub">No valued tokens</text></svg>`;
  }

  let cumulativeOffset = 0;
  const segments = activeItems.map((item) => {
    const fraction = item.usdValue / totalUsd;
    const dashLen = fraction * circumference;
    const gapLen = Math.max(0, circumference - dashLen);
    const offset = -cumulativeOffset;
    cumulativeOffset += dashLen;
    const color = escapeXml(item.color || '#9945FF');
    const title = escapeXml(`${item.symbol}: ${item.sharePct.toFixed(1)}% (${formatCompactUsd(item.usdValue)})`);

    return `<circle cx="${cx}" cy="${cy}" r="${radius}" fill="none" stroke="${color}" stroke-width="${strokeWidth}" stroke-dasharray="${dashLen.toFixed(2)} ${gapLen.toFixed(2)}" stroke-dashoffset="${offset.toFixed(2)}" transform="rotate(-90 ${cx} ${cy})"><title>${title}</title></circle>`;
  });

  const totalLabel = escapeXml(formatCompactUsd(totalUsd));
  const subLabel = escapeXml(`${activeItems.length} asset${activeItems.length === 1 ? '' : 's'}`);

  return `<svg class="donut-svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="Portfolio USD allocation donut totaling ${totalLabel}"><title>Portfolio Allocation (${totalLabel})</title><circle cx="${cx}" cy="${cy}" r="${radius}" fill="none" stroke="currentColor" stroke-opacity="0.08" stroke-width="${strokeWidth}" />${segments.join('')}<text x="${cx}" y="${cy - 4}" text-anchor="middle" class="donut-total">${totalLabel}</text><text x="${cx}" y="${cy + 17}" text-anchor="middle" class="donut-sub">${subLabel}</text></svg>`;
}

/**
 * Generates a deterministic 21x21 QR-style SVG payload preview card for Solana Pay URIs.
 */
export function renderQrMatrixSvg(payload, { size = 180, modules = 21 } = {}) {
  const safePayload = String(payload || 'solana:');
  const quiet = 2;
  const totalCells = modules + quiet * 2;
  const cellSize = size / totalCells;

  function inFinder(r, c) {
    const topLeft = r < 7 && c < 7;
    const topRight = r < 7 && c >= modules - 7;
    const bottomLeft = r >= modules - 7 && c < 7;
    return topLeft || topRight || bottomLeft;
  }

  function isFinderDark(r, c) {
    const lr = r >= modules - 7 ? r - (modules - 7) : r;
    const lc = c >= modules - 7 ? c - (modules - 7) : c;
    if (lr === 0 || lr === 6 || lc === 0 || lc === 6) return true;
    if (lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4) return true;
    return false;
  }

  const rects = [];
  const baseSeed = hashString(safePayload);

  for (let r = 0; r < modules; r += 1) {
    for (let c = 0; c < modules; c += 1) {
      let dark = false;
      if (inFinder(r, c)) {
        dark = isFinderDark(r, c);
      } else if (
        (r === 7 && (c < 8 || c >= modules - 8)) ||
        (c === 7 && (r < 8 || r >= modules - 8)) ||
        (r === modules - 8 && c < 8)
      ) {
        dark = false;
      } else if (r === 6 || c === 6) {
        dark = (r + c) % 2 === 0;
      } else {
        const cellHash = hashString(`${baseSeed}:${r}:${c}:${safePayload.charCodeAt((r * modules + c) % safePayload.length)}`);
        dark = (cellHash & 1) === 1;
      }

      if (dark) {
        const x = ((c + quiet) * cellSize).toFixed(2);
        const y = ((r + quiet) * cellSize).toFixed(2);
        const w = (cellSize + 0.12).toFixed(2);
        rects.push(`<rect x="${x}" y="${y}" width="${w}" height="${w}" rx="0.6" />`);
      }
    }
  }

  return `<svg class="qr-svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="Solana Pay QR-style SVG payload card"><title>Solana Pay QR-style Payload</title><rect width="${size}" height="${size}" rx="12" fill="#ffffff" /><g fill="#0b1020">${rects.join('')}</g></svg>`;
}
