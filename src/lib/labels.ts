import { parseDate } from './dates';
import type { ISODate } from './types';

export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const MONTHS_SHORT = MONTHS.map((m) => m.slice(0, 3));
const WEEKDAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** "Wed, Aug 12" */
export function dayLabel(date: ISODate): string {
  const d = parseDate(date);
  return `${WEEKDAYS_SHORT[d.getUTCDay()]}, ${MONTHS_SHORT[d.getUTCMonth()]} ${d.getUTCDate()}`;
}

/** "Wed, Aug 12, 2026" */
export function longDayLabel(date: ISODate): string {
  return `${dayLabel(date)}, ${parseDate(date).getUTCFullYear()}`;
}

/** "Aug 12" */
export function shortDayLabel(date: ISODate): string {
  const d = parseDate(date);
  return `${MONTHS_SHORT[d.getUTCMonth()]} ${d.getUTCDate()}`;
}

export function weekdayShort(date: ISODate): string {
  return WEEKDAYS_SHORT[parseDate(date).getUTCDay()];
}
