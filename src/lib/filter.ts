import { signedAmount } from './balance';
import type { Cents, Entry, EntryType } from './types';

/** What the Entries screen shows: every empty part matches everything */
export type EntryFilter = {
  /** Picked tags; none means any entry, tagged or not */
  tags: string[];
  /** 'any': the entry has at least one picked tag; 'all': it has every one */
  match: 'any' | 'all';
  /** Picked types; none means every type */
  types: EntryType[];
  /** `YYYY-MM`, or null for every month */
  month: string | null;
  /** Text to find in the description, ignoring case and accents */
  query: string;
};

export const EMPTY_FILTER: EntryFilter = { tags: [], match: 'any', types: [], month: null, query: '' };

/** Lower case without accents, so "cafe" finds "Café" */
function fold(text: string) {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

/** The entries the filter matches, oldest first (same-day entries in the order they were added) */
export function filterEntries(entries: Entry[], filter: EntryFilter): Entry[] {
  const query = fold(filter.query.trim());
  return entries
    .filter((e) => {
      if (filter.month && !e.date.startsWith(`${filter.month}-`)) return false;
      if (filter.types.length && !filter.types.includes(e.type)) return false;
      if (filter.tags.length) {
        const has = (t: string) => e.tags.includes(t);
        if (filter.match === 'all' ? !filter.tags.every(has) : !filter.tags.some(has)) return false;
      }
      return !query || fold(e.description).includes(query);
    })
    .sort((a, b) => (a.date === b.date ? a.createdAt - b.createdAt : a.date < b.date ? -1 : 1));
}

/** The signed total of some entries, and the total of each type (positive amounts) */
export function summarize(entries: Entry[]): { total: Cents; byType: Partial<Record<EntryType, Cents>> } {
  const byType: Partial<Record<EntryType, Cents>> = {};
  let total = 0;
  for (const e of entries) {
    total += signedAmount(e);
    byType[e.type] = (byType[e.type] ?? 0) + e.amount;
  }
  return { total, byType };
}
