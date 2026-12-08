import type { ISODate } from './types';

// Dates are handled as UTC midnights so that adding days never trips over daylight saving time.

export function parseDate(date: ISODate): Date {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function formatDate(date: Date): ISODate {
  return date.toISOString().slice(0, 10);
}

export function makeDate(year: number, month: number, day: number): ISODate {
  return formatDate(new Date(Date.UTC(year, month - 1, day)));
}

/** Today on the device's own calendar */
export function today(now = new Date()): ISODate {
  return makeDate(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

export function addDays(date: ISODate, days: number): ISODate {
  const d = parseDate(date);
  d.setUTCDate(d.getUTCDate() + days);
  return formatDate(d);
}

/** The same day `months` later, clamped to the month's last day (Jan 31 + 1 month = Feb 28) */
export function addMonths(date: ISODate, months: number): ISODate {
  const { year, month, day } = parts(date);
  const index = year * 12 + (month - 1) + months;
  const y = Math.floor(index / 12);
  const m = (index % 12) + 1;
  return makeDate(y, m, Math.min(day, daysInMonth(y, m)));
}

export function parts(date: ISODate) {
  const [year, month, day] = date.split('-').map(Number);
  return { year, month, day };
}

/** `month` is 1–12 */
export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** Days from `a` to `b`: positive when `b` is later */
export function daysBetween(a: ISODate, b: ISODate): number {
  return Math.round((parseDate(b).getTime() - parseDate(a).getTime()) / 86_400_000);
}

/** Every day from `from` to `to`, both included */
export function eachDay(from: ISODate, to: ISODate): ISODate[] {
  const days: ISODate[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) days.push(d);
  return days;
}

/** 0 = Sunday */
export function weekday(date: ISODate): number {
  return parseDate(date).getUTCDay();
}
