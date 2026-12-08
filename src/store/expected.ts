import { randomUUID } from 'expo-crypto';

import { monthlyDailyCost } from '@/lib/daily-cost';
import type { ExpectedExpense } from '@/lib/types';

import { createPersistentStore } from './create-store';

/** The Daily cost list: what the person expects to spend day to day each month */
const store = createPersistentStore<ExpectedExpense[]>('expected', [], (raw) =>
  Array.isArray(raw) ? (raw as ExpectedExpense[]) : [],
);

export const getExpected = store.get;
export const subscribeExpected = store.subscribe;
/** For sync: replaces the whole list at once */
export const replaceExpected = store.set;

export function useExpected() {
  return store.useValue();
}

export function useMonthlyDailyCost() {
  return monthlyDailyCost(store.useValue());
}

export function saveExpected(item: { id?: string; name: string; amount: number }) {
  const now = Date.now();
  const list = store.get();
  if (item.id && list.some((e) => e.id === item.id)) {
    store.set(list.map((e) => (e.id === item.id ? { ...e, ...item, id: e.id, updatedAt: now } : e)));
  } else {
    store.set([...list, { id: randomUUID(), name: item.name, amount: item.amount, updatedAt: now }]);
  }
}

export function deleteExpected(id: string) {
  store.set(store.get().filter((e) => e.id !== id));
}
