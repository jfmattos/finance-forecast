import { dailyCostOn } from './daily-cost';
import { addDays } from './dates';
import type { Cents, Entry, EntryType, ISODate } from './types';

export type DaySums = Record<EntryType, Cents> & {
  /**
   * The daily cost expected on this day: today and later days, until a daily entry is made that
   * day (what was really spent replaces the estimate). It's gone once a day has passed.
   */
  forecast: Cents;
};

export type Day = DaySums & {
  date: ISODate;
  /** The balance at the end of the day */
  balance: Cents;
};

/** +1 for money in, −1 for money out */
export function signOf(type: EntryType): 1 | -1 {
  return type === 'income' ? 1 : -1;
}

export function signedAmount(entry: Pick<Entry, 'type' | 'amount'>): Cents {
  return signOf(entry.type) * entry.amount;
}

/** Earliest first; entries on the same day in the order they were added */
export function compareEntries(a: Entry, b: Entry): number {
  return a.date < b.date ? -1 : a.date > b.date ? 1 : a.createdAt - b.createdAt;
}

/**
 * The starting balance is the earliest entry: the first one the person adds becomes it, and
 * deleting it lets the next earliest take its place.
 */
export function startingEntry(entries: Entry[]): Entry | null {
  let first: Entry | null = null;
  for (const e of entries) if (!first || compareEntries(e, first) < 0) first = e;
  return first;
}

/**
 * The first day the daily cost can apply: the starting balance's date, or today when there are
 * no entries yet, so a new account already sees its daily cost coming off a balance of 0. Either
 * way the daily cost applies from today on: today keeps its estimate until midnight, and past
 * days count only the daily entries actually made.
 */
export function forecastStart(entries: Entry[], todayDate: ISODate): ISODate {
  return startingEntry(entries)?.date ?? todayDate;
}

/**
 * The daily cost that comes off on `date`, or 0. `spentDaily` is the day's daily entries: once
 * there is any, what was really spent replaces the estimate.
 */
export function forecastOn(date: ISODate, start: ISODate, todayDate: ISODate, monthlyDailyCost: Cents, spentDaily: Cents): Cents {
  return date >= start && date >= todayDate && spentDaily === 0 ? dailyCostOn(date, monthlyDailyCost) : 0;
}

export function groupByDate(entries: Entry[]): Map<ISODate, Entry[]> {
  const map = new Map<ISODate, Entry[]>();
  for (const e of [...entries].sort(compareEntries)) {
    const list = map.get(e.date);
    if (list) list.push(e);
    else map.set(e.date, [e]);
  }
  return map;
}

export function emptySums(): DaySums {
  return { income: 0, expense: 0, daily: 0, savings: 0, card: 0, forecast: 0 };
}

/**
 * Every day from `from` to `to` with its sums and end-of-day balance:
 * `balance = previous + income − expense − daily − savings − card − forecast`.
 * Days before the starting balance have a balance of 0 and no forecast.
 */
export function computeDays(
  entries: Entry[],
  monthlyDailyCost: Cents,
  todayDate: ISODate,
  from: ISODate,
  to: ISODate,
): Day[] {
  const start = forecastStart(entries, todayDate);
  const byDate = groupByDate(entries);
  const days: Day[] = [];
  let balance = 0;

  // The balance carries over from the start, so begin there when it's earlier
  const first = start < from ? start : from;
  for (let date = first; date <= to; date = addDays(date, 1)) {
    const sums = emptySums();
    for (const e of byDate.get(date) ?? []) sums[e.type] += e.amount;
    sums.forecast = forecastOn(date, start, todayDate, monthlyDailyCost, sums.daily);

    balance += sums.income - sums.expense - sums.daily - sums.savings - sums.card - sums.forecast;
    if (date >= from) days.push({ date, ...sums, balance });
  }
  return days;
}
