import { emptySums, forecastOn, forecastStart, startingEntry, type DaySums } from './balance';
import { daysInMonth, makeDate, parts } from './dates';
import type { Cents, Entry, ISODate } from './types';

export type MonthTotals = {
  year: number;
  /** 1–12 */
  month: number;
  /** The month's movements, the starting balance included in income */
  movements: DaySums;
  /** Days of the month that still carry the daily cost */
  forecastDays: number;
  /** Income without the starting balance: the figure the cards use */
  income: Cents;
  /** income − expense − daily − savings − card − forecast */
  performance: Cents;
  /** savings ÷ income, from 0 to 1 (0 when there is no income) */
  saved: number;
  /** expense + daily + card + forecast */
  monthlyCosts: Cents;
  /** Real daily spending ÷ days elapsed in the month */
  dailyAverage: Cents;
};

export function monthTotals(
  entries: Entry[],
  monthlyDailyCost: Cents,
  todayDate: ISODate,
  year: number,
  month: number,
): MonthTotals {
  const first = makeDate(year, month, 1);
  const length = daysInMonth(year, month);
  const last = makeDate(year, month, length);
  const starting = startingEntry(entries);

  const movements = emptySums();
  /** Daily entries by date: a day with any has no estimate */
  const spentDaily = new Map<ISODate, Cents>();
  for (const e of entries) {
    if (e.date < first || e.date > last) continue;
    movements[e.type] += e.amount;
    if (e.type === 'daily') spentDaily.set(e.date, (spentDaily.get(e.date) ?? 0) + e.amount);
  }

  const start = forecastStart(entries, todayDate);
  let forecastDays = 0;
  for (let day = 1; day <= length; day++) {
    const date = makeDate(year, month, day);
    const forecast = forecastOn(date, start, todayDate, monthlyDailyCost, spentDaily.get(date) ?? 0);
    if (forecast > 0) {
      movements.forecast += forecast;
      forecastDays++;
    }
  }

  const startingIncome =
    starting && starting.type === 'income' && starting.date >= first && starting.date <= last
      ? starting.amount
      : 0;
  // A negative starting balance is entered as an expense; it isn't a cost of the month either
  const startingExpense =
    starting && starting.type === 'expense' && starting.date >= first && starting.date <= last
      ? starting.amount
      : 0;
  const income = movements.income - startingIncome;
  const expense = movements.expense - startingExpense;

  const { year: ty, month: tm, day: td } = parts(todayDate);
  const elapsed =
    year < ty || (year === ty && month < tm) ? length : year === ty && month === tm ? td : 0;

  const monthlyCosts = expense + movements.daily + movements.card + movements.forecast;
  return {
    year,
    month,
    movements,
    forecastDays,
    income,
    performance: income - monthlyCosts - movements.savings,
    saved: income > 0 ? movements.savings / income : 0,
    monthlyCosts,
    dailyAverage: elapsed > 0 ? Math.round(movements.daily / elapsed) : 0,
  };
}

export function yearTotals(
  entries: Entry[],
  monthlyDailyCost: Cents,
  todayDate: ISODate,
  year: number,
): MonthTotals[] {
  return Array.from({ length: 12 }, (_, i) =>
    monthTotals(entries, monthlyDailyCost, todayDate, year, i + 1),
  );
}
