import { daysInMonth, parts } from './dates';
import type { Cents, ExpectedExpense, ISODate } from './types';

export function monthlyDailyCost(expenses: ExpectedExpense[]): Cents {
  return expenses.reduce((sum, e) => sum + e.amount, 0);
}

/**
 * The daily cost on `date`: the monthly total divided by that month's real length. The leftover
 * cents go to the first days, so the days of a month always add up to the monthly total.
 */
export function dailyCostOn(date: ISODate, monthlyTotal: Cents): Cents {
  const { year, month, day } = parts(date);
  const days = daysInMonth(year, month);
  const base = Math.floor(monthlyTotal / days);
  const leftover = monthlyTotal - base * days;
  return base + (day <= leftover ? 1 : 0);
}

/** What one day of that month usually costs, for display ("R$ 55,00 a day") */
export function dailyCostPerDay(year: number, month: number, monthlyTotal: Cents): Cents {
  return Math.round(monthlyTotal / daysInMonth(year, month));
}
