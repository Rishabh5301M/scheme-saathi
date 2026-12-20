const INR_FORMATTER = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

const NUMBER_FORMATTER = new Intl.NumberFormat('en-IN', {
  maximumFractionDigits: 0,
});

const PERCENT_FORMATTER = new Intl.NumberFormat('en-IN', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 2,
});

export function formatINR(value: number): string {
  if (!Number.isFinite(value)) return '₹0';
  return INR_FORMATTER.format(Math.round(value));
}

export function formatIndianNumber(value: number): string {
  if (!Number.isFinite(value)) return '0';
  return NUMBER_FORMATTER.format(Math.round(value));
}

export function formatPercent(value: number): string {
  if (!Number.isFinite(value)) return '0.0%';
  return `${PERCENT_FORMATTER.format(value)}%`;
}

export function formatCompactINR(value: number): string {
  if (!Number.isFinite(value)) return '₹0';
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (abs >= 10000000) {
    return `${sign}₹${(abs / 10000000).toFixed(2).replace(/\.00$/, '')} Cr`;
  }
  if (abs >= 100000) {
    return `${sign}₹${(abs / 100000).toFixed(2).replace(/\.00$/, '')} L`;
  }
  return formatINR(value);
}

export function parseNumericInput(raw: string): number | undefined {
  const cleaned = raw.replace(/[^0-9.]/g, '');
  if (!cleaned) return undefined;
  const parsed = Number(cleaned);
  if (!Number.isFinite(parsed) || parsed < 0) return undefined;
  return parsed;
}

export function parseSpokenIndianNumber(transcript: string): number | undefined {
  const lower = transcript.toLowerCase().replace(/,/g, ' ').trim();
  if (!lower) return undefined;

  const directDigits = lower.replace(/[^0-9.]/g, '');
  const hasLakh = /\b(lakh|lac|lakhs|lacs|लाख)\b/i.test(lower);
  const hasCrore = /\b(crore|crores|cr|करोड़|करोड)\b/i.test(lower);
  const hasThousand = /\b(thousand|k|हज़ार|हजार)\b/i.test(lower);

  if (directDigits) {
    const num = Number(directDigits);
    if (!Number.isFinite(num)) return undefined;
    if (hasCrore) return Math.round(num * 10000000);
    if (hasLakh) return Math.round(num * 100000);
    if (hasThousand) return Math.round(num * 1000);
    return Math.round(num);
  }
  return undefined;
}
