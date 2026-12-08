import { randomUUID } from 'expo-crypto';

import { addMonths } from '@/lib/dates';
import type { Entry, ISODate } from '@/lib/types';

import { createPersistentStore } from './create-store';

const store = createPersistentStore<Entry[]>('entries', [], (raw) =>
  Array.isArray(raw) ? (raw as Entry[]) : [],
);

export const getEntries = store.get;
export const subscribeEntries = store.subscribe;
/** For sync: replaces every entry at once */
export const replaceEntries = store.set;

export function useEntries() {
  return store.useValue();
}

export type EntryInput = Pick<Entry, 'type' | 'amount' | 'description' | 'date' | 'tags'>;

/**
 * Adds an entry, or with `repeat` > 1 one entry per month for that many months, all sharing a
 * series id so they can be edited together later.
 */
export function addEntry(input: EntryInput, repeat = 1) {
  const now = Date.now();
  const seriesId = repeat > 1 ? randomUUID() : null;
  const created: Entry[] = Array.from({ length: Math.max(1, repeat) }, (_, i) => ({
    ...input,
    id: randomUUID(),
    date: addMonths(input.date, i),
    seriesId,
    createdAt: now + i,
    updatedAt: now,
  }));
  store.set([...store.get(), ...created]);
}

/** Which entries an edit or delete applies to */
export type Scope = 'one' | 'following';

function inScope(target: Entry, e: Entry, scope: Scope) {
  if (scope === 'one' || !target.seriesId) return e.id === target.id;
  return e.seriesId === target.seriesId && e.date >= target.date;
}

/**
 * Updates one entry, or it and the later entries of its series. A changed date moves every
 * affected entry by the same number of months.
 */
export function updateEntry(id: string, input: EntryInput, scope: Scope = 'one') {
  const entries = store.get();
  const target = entries.find((e) => e.id === id);
  if (!target) return;
  const now = Date.now();
  const monthShift = monthsBetween(target.date, input.date);
  store.set(
    entries.map((e) => {
      if (!inScope(target, e, scope)) return e;
      const date = e.id === target.id ? input.date : addMonths(e.date, monthShift);
      return { ...e, ...input, date, updatedAt: now };
    }),
  );
}

export function deleteEntry(id: string, scope: Scope = 'one') {
  const entries = store.get();
  const target = entries.find((e) => e.id === id);
  if (!target) return;
  store.set(entries.filter((e) => !inScope(target, e, scope)));
}

/** Whole months from `a` to `b`, ignoring the day */
function monthsBetween(a: ISODate, b: ISODate) {
  const [ay, am] = a.split('-').map(Number);
  const [by, bm] = b.split('-').map(Number);
  return (by - ay) * 12 + (bm - am);
}

export function renameTagInEntries(from: string, to: string) {
  store.set(
    store.get().map((e) =>
      e.tags.includes(from) ? { ...e, tags: [...new Set(e.tags.map((t) => (t === from ? to : t)))], updatedAt: Date.now() } : e,
    ),
  );
}

export function removeTagFromEntries(tag: string) {
  store.set(
    store.get().map((e) => (e.tags.includes(tag) ? { ...e, tags: e.tags.filter((t) => t !== tag), updatedAt: Date.now() } : e)),
  );
}

export function seriesSize(entry: Entry, entries: Entry[]) {
  return entry.seriesId ? entries.filter((e) => e.seriesId === entry.seriesId).length : 1;
}
