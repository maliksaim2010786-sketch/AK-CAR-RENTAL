import type { CurrencyCode } from '../types.ts';

export const PKR_PER_USD = 278;

export function formatMoney(amountPkr: number, currency: CurrencyCode): string {
  if (currency === 'USD') {
    const usd = Math.round(amountPkr / PKR_PER_USD);
    return `$${usd.toLocaleString('en-US')}`;
  }
  return `PKR ${amountPkr.toLocaleString('en-PK')}`;
}

export function getOffsetDate(offsetDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

export function formatDisplayDate(dateStr: string): string {
  if (!dateStr) return '—';
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}
