import type { Entry, EntryType, ExpectedExpense } from '@/lib/types';
import { getEntries, replaceEntries, subscribeEntries } from '@/store/entries';
import { getExpected, replaceExpected, subscribeExpected } from '@/store/expected';
import { getSettings, replaceSettings, subscribeSettings, type Appearance, type Settings } from '@/store/settings';
import { getTags, replaceTags, subscribeTags } from '@/store/tags';
import type { Database } from '@/types/database';

type Tables = Database['public']['Tables'];
export type TableName = 'entries' | 'expected_expenses' | 'tags' | 'savings_goals' | 'settings';
type Row<T extends TableName> = Tables[T]['Row'];
type Insert<T extends TableName> = Tables[T]['Insert'];

/**
 * One kind of record that syncs: how to read it from its local store, turn it into a database
 * row and back, and apply downloaded rows. Records are identified by a string key (an id, a tag
 * name, a year), so the outbox can track them all the same way.
 */
export type Collection<T extends TableName = TableName, Item = unknown> = {
  table: T;
  /** The columns `upsert` matches on */
  conflict: string;
  /** The records on this device, by key */
  read(): Map<string, Item>;
  subscribe(listener: () => void): () => void;
  /** The row to upload for a record that exists on this device */
  toRow(item: Item, key: string, userId: string): Insert<T>;
  /**
   * What a record missing from this device becomes on the server: `soft` sets deleted_at on
   * rows matching `keyColumn`; otherwise the row it returns is uploaded
   */
  removed: { soft: true; keyColumn: string } | { soft: false; toRow(key: string, userId: string): Insert<T> };
  keyOf(row: Row<T>): string;
  /** Applies downloaded rows to the local store, skipping the keys in `skip` */
  apply(rows: Row<T>[], skip: (key: string) => boolean): void;
  /** Whether the first upload from this device includes this collection's records */
  uploadOnFirstSignIn(): boolean;
};

const iso = (ms: number) => new Date(ms).toISOString();

/** Rows newest-last, deletions removing their record, everything else replacing it */
function merge<Item>(
  current: Map<string, Item>,
  rows: { deleted_at?: string | null }[],
  keyOf: (row: never) => string,
  toItem: (row: never, existing: Item | undefined) => Item,
  skip: (key: string) => boolean,
) {
  const next = new Map(current);
  let changed = false;
  for (const row of rows) {
    const key = keyOf(row as never);
    if (skip(key)) continue;
    if (row.deleted_at) {
      changed = next.delete(key) || changed;
      continue;
    }
    const item = toItem(row as never, next.get(key));
    if (JSON.stringify(item) !== JSON.stringify(next.get(key))) {
      next.set(key, item);
      changed = true;
    }
  }
  return changed ? next : null;
}

const entries: Collection<'entries', Entry> = {
  table: 'entries',
  conflict: 'user_id,id',
  read: () => new Map(getEntries().map((e) => [e.id, e])),
  subscribe: subscribeEntries,
  toRow: (e, _key, userId) => ({
    user_id: userId,
    id: e.id,
    type: e.type,
    amount: e.amount,
    description: e.description,
    date: e.date,
    tags: e.tags,
    series_id: e.seriesId,
    created_at: iso(e.createdAt),
    // Uploading an entry that exists here also brings it back if it was deleted elsewhere
    deleted_at: null,
  }),
  removed: { soft: true, keyColumn: 'id' },
  keyOf: (row) => row.id,
  apply(rows, skip) {
    const next = merge<Entry>(
      entries.read(),
      rows,
      (row: Row<'entries'>) => row.id,
      (row: Row<'entries'>) => ({
        id: row.id,
        type: row.type as EntryType,
        amount: row.amount,
        description: row.description,
        date: row.date,
        tags: row.tags,
        seriesId: row.series_id,
        createdAt: Date.parse(row.created_at),
        updatedAt: Date.parse(row.updated_at),
      }),
      skip,
    );
    if (next) replaceEntries([...next.values()]);
  },
  uploadOnFirstSignIn: () => true,
};

const expected: Collection<'expected_expenses', ExpectedExpense> = {
  table: 'expected_expenses',
  conflict: 'user_id,id',
  read: () => new Map(getExpected().map((e) => [e.id, e])),
  subscribe: subscribeExpected,
  toRow: (e, _key, userId) => ({ user_id: userId, id: e.id, name: e.name, amount: e.amount, deleted_at: null }),
  removed: { soft: true, keyColumn: 'id' },
  keyOf: (row) => row.id,
  apply(rows, skip) {
    const next = merge<ExpectedExpense>(
      expected.read(),
      rows,
      (row: Row<'expected_expenses'>) => row.id,
      (row: Row<'expected_expenses'>) => ({ id: row.id, name: row.name, amount: row.amount, updatedAt: Date.parse(row.updated_at) }),
      skip,
    );
    if (next) replaceExpected([...next.values()]);
  },
  uploadOnFirstSignIn: () => true,
};

const tags: Collection<'tags', string> = {
  table: 'tags',
  conflict: 'user_id,name',
  read: () => new Map(getTags().map((t) => [t, t])),
  subscribe: subscribeTags,
  // created_at is left out, so the server keeps the date a tag was first added
  toRow: (name, _key, userId) => ({ user_id: userId, name, deleted_at: null }),
  removed: { soft: true, keyColumn: 'name' },
  keyOf: (row) => row.name,
  apply(rows, skip) {
    // Tags new to this device go at the end, in the order they were created
    const sorted = [...rows].sort((a, b) => a.created_at.localeCompare(b.created_at));
    const next = merge<string>(
      tags.read(),
      sorted,
      (row: Row<'tags'>) => row.name,
      (row: Row<'tags'>) => row.name,
      skip,
    );
    if (next) replaceTags([...next.values()]);
  },
  uploadOnFirstSignIn: () => true,
};

/** Savings goals live in the settings store, but sync one row per year */
const savingsGoals: Collection<'savings_goals', number> = {
  table: 'savings_goals',
  conflict: 'user_id,year',
  read: () => new Map(Object.entries(getSettings().savingsGoals)),
  subscribe: subscribeSettings,
  toRow: (amount, year, userId) => ({ user_id: userId, year: Number(year), amount }),
  // 0 means no goal: a goal removed here clears it on the server
  removed: { soft: false, toRow: (year, userId) => ({ user_id: userId, year: Number(year), amount: 0 }) },
  keyOf: (row) => String(row.year),
  apply(rows, skip) {
    const goals = { ...getSettings().savingsGoals };
    let changed = false;
    for (const row of rows) {
      const year = String(row.year);
      if (skip(year) || (goals[year] ?? 0) === row.amount) continue;
      if (row.amount === 0) delete goals[year];
      else goals[year] = row.amount;
      changed = true;
    }
    if (changed) replaceSettings({ ...getSettings(), savingsGoals: goals });
  },
  uploadOnFirstSignIn: () => true,
};

/** Currency, balance ranges and appearance: one row per person */
const SETTINGS_KEY = 'settings';
type SettingsFields = Pick<Settings, 'currency' | 'limits' | 'appearance'>;

const settings: Collection<'settings', SettingsFields> = {
  table: 'settings',
  conflict: 'user_id',
  read: () => {
    const { currency, limits, appearance } = getSettings();
    return new Map([[SETTINGS_KEY, { currency, limits, appearance }]]);
  },
  subscribe: subscribeSettings,
  toRow: (s, _key, userId) => ({ user_id: userId, currency: s.currency, limits: s.limits, appearance: s.appearance }),
  // Settings always exist, so this never runs
  removed: { soft: false, toRow: (key, userId) => settings.toRow(settings.read().get(key)!, key, userId) },
  keyOf: () => SETTINGS_KEY,
  apply(rows, skip) {
    const row = rows.at(-1);
    if (!row || skip(SETTINGS_KEY)) return;
    const current = getSettings();
    const next: Settings = {
      ...current,
      currency: row.currency,
      limits: row.limits as Settings['limits'],
      appearance: row.appearance as Appearance,
      updatedAt: Date.parse(row.updated_at),
    };
    const fields = (s: Settings) => JSON.stringify([s.currency, s.limits, s.appearance]);
    if (fields(next) !== fields(current)) replaceSettings(next);
  },
  // A device that never changed its settings mustn't overwrite the account's with defaults
  uploadOnFirstSignIn: () => getSettings().updatedAt > 0,
};

/** In upload and download order; none of the tables references another, so any order works */
export const COLLECTIONS = [tags, entries, expected, savingsGoals, settings] as unknown as Collection[];
