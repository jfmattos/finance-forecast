import type { Cents } from './types';

export type Currency = {
  code: string;
  /** Locale used to format amounts, e.g. pt-BR for "R$ 1.234,56" */
  locale: string;
  name: string;
};

export const CURRENCIES: Currency[] = [
  { code: 'BRL', locale: 'pt-BR', name: 'Brazilian real' },
  { code: 'USD', locale: 'en-US', name: 'US dollar' },
  { code: 'EUR', locale: 'de-DE', name: 'Euro' },
  { code: 'GBP', locale: 'en-GB', name: 'British pound' },
  { code: 'CAD', locale: 'en-CA', name: 'Canadian dollar' },
  { code: 'AUD', locale: 'en-AU', name: 'Australian dollar' },
  { code: 'JPY', locale: 'ja-JP', name: 'Japanese yen' },
  { code: 'ARS', locale: 'es-AR', name: 'Argentine peso' },
  { code: 'MXN', locale: 'es-MX', name: 'Mexican peso' },
  { code: 'CHF', locale: 'de-CH', name: 'Swiss franc' },
];

export function currencyByCode(code: string): Currency {
  return CURRENCIES.find((c) => c.code === code) ?? CURRENCIES[0];
}

const formatters = new Map<string, Intl.NumberFormat>();

function formatter(currency: Currency, compact: boolean) {
  const key = `${currency.code}:${compact}`;
  let f = formatters.get(key);
  if (!f) {
    f = new Intl.NumberFormat(currency.locale, {
      style: 'currency',
      currency: currency.code,
      ...(compact ? { maximumFractionDigits: 0, minimumFractionDigits: 0 } : {}),
    });
    formatters.set(key, f);
  }
  return f;
}

/** "R$ 1.234,56", or "−R$ 1.234,56" for negative amounts */
export function formatMoney(cents: Cents, currency: Currency, options: { whole?: boolean } = {}) {
  const text = formatter(currency, !!options.whole).format(Math.abs(cents) / 100);
  return cents < 0 ? `−${text}` : text;
}

/** Short form for calendar cells: "932", "−1.3K", "12K" */
export function formatShort(cents: Cents): string {
  const v = cents / 100;
  const a = Math.abs(v);
  const sign = v < 0 ? '−' : '';
  if (a < 1000) return sign + Math.round(a);
  if (a < 10_000) return sign + (a / 1000).toFixed(1) + 'K';
  return sign + Math.round(a / 1000) + 'K';
}

/** The number without the currency symbol, for input fields: "1.234,56" */
export function formatPlain(cents: Cents, currency: Currency): string {
  return new Intl.NumberFormat(currency.locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(cents / 100);
}

/**
 * Reads what the person typed as an amount in cents. Accepts "1.234,56", "1,234.56", "1234.5"
 * and "1234": the last "," or "." followed by one or two digits is the decimal separator.
 */
export function parseMoney(text: string): Cents | null {
  const clean = text.replace(/[^\d.,]/g, '');
  if (!clean) return null;
  const match = clean.match(/^(.*)[.,](\d{1,2})$/);
  const whole = (match ? match[1] : clean).replace(/[.,]/g, '');
  const fraction = match ? match[2].padEnd(2, '0') : '00';
  const cents = Number(whole || '0') * 100 + Number(fraction);
  return Number.isFinite(cents) ? cents : null;
}
