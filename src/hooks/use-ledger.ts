import { useMemo } from 'react';

import { computeDays, type Day } from '@/lib/balance';
import { today } from '@/lib/dates';
import { currencyByCode, formatMoney, type Currency } from '@/lib/money';
import { useEntries } from '@/store/entries';
import { useMonthlyDailyCost } from '@/store/expected';
import { useSettings } from '@/store/settings';

export function useCurrency(): Currency {
  return currencyByCode(useSettings().currency);
}

/** Formats cents in the chosen currency */
export function useMoney() {
  const currency = useCurrency();
  return (cents: number, options?: { whole?: boolean }) => formatMoney(cents, currency, options);
}

export function useToday() {
  return today();
}

/** Every day from `from` to `to`, with its sums and balance */
export function useDays(from: string, to: string): Day[] {
  const entries = useEntries();
  const daily = useMonthlyDailyCost();
  const todayDate = useToday();
  return useMemo(() => computeDays(entries, daily, todayDate, from, to), [entries, daily, todayDate, from, to]);
}

export function useDay(date: string): Day {
  return useDays(date, date)[0];
}
