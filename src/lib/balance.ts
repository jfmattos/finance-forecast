import { dailyCostOn } from './daily-cost';
import { addDays } from './dates';
import type { Cents, Entry, EntryType, ISODate } from './types';

export type DaySums = Record<EntryType, Cents> & {
  /** The daily cost still expected on this day: only on days after today */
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
  const start = startingEntry(entries)?.date ?? null;
  const byDate = groupByDate(entries);
  const days: Day[] = [];
  let balance = 0;

  // The balance carries over from the starting balance, so begin there when it's earlier
  const first = start && start < from ? start : from;
  for (let date = first; date <= to; date = addDays(date, 1)) {
    const sums = emptySums();
    for (const e of byDate.get(date) ?? []) sums[e.type] += e.amount;
    if (start && date >= start && date > todayDate) sums.forecast = dailyCostOn(date, monthlyDailyCost);

    balance += sums.income - sums.expense - sums.daily - sums.savings - sums.card - sums.forecast;
    if (date >= from) days.push({ date, ...sums, balance });
  }
  return days;
}
