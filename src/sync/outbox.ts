import { createPersistentStore } from '@/store/create-store';

import { COLLECTIONS, type TableName } from './collections';

/**
 * What changed on this device and hasn't reached the server yet. It records *which* records
 * changed, not how: pushing reads their current value, so ten edits to one entry upload once.
 * Each key keeps the number of the change that marked it, so a push only clears the keys
 * nothing has touched since it started.
 *
 * Saved to localStorage, so changes made offline survive the app being closed.
 */
export type Outbox = {
  /** Keys to upload, by table; a key with no record on this device is a deletion */
  changes: Partial<Record<TableName, Record<string, number>>>;
  /** Increases with every change */
  seq: number;
};

const EMPTY: Outbox = { changes: {}, seq: 0 };

const store = createPersistentStore<Outbox>('sync-outbox', EMPTY, (raw) => ({ ...EMPTY, ...(raw as Partial<Outbox>) }));

export const getOutbox = store.get;
export const subscribeOutbox = store.subscribe;

export function pendingCount(outbox: Outbox) {
  return Object.values(outbox.changes).reduce((sum, keys) => sum + Object.keys(keys ?? {}).length, 0);
}

export function usePendingCount() {
  return pendingCount(store.useValue());
}

export function isPending(outbox: Outbox, table: TableName, key: string) {
  return outbox.changes[table]?.[key] !== undefined;
}

/** Removes what a push sent, unless it changed again while the push was running */
export function clearSent(sent: Outbox) {
  const current = store.get();
  const changes: Outbox['changes'] = {};
  for (const [table, keys] of Object.entries(current.changes) as [TableName, Record<string, number>][]) {
    const kept = Object.entries(keys).filter(([key, seq]) => sent.changes[table]?.[key] !== seq);
    if (kept.length > 0) changes[table] = Object.fromEntries(kept);
  }
  store.set({ ...current, changes });
}

/** Forgets every change, after signing out */
export function clearOutbox() {
  store.set(EMPTY);
}

function mark(table: TableName, keys: Iterable<string>) {
  const outbox = store.get();
  let seq = outbox.seq;
  const marked = { ...outbox.changes[table] };
  for (const key of keys) marked[key] = ++seq;
  if (seq !== outbox.seq) store.set({ changes: { ...outbox.changes, [table]: marked }, seq });
}

/**
 * Marks every record on this device to upload. Runs the first time an account signs in on a
 * device, so what was entered before signing in (or before sync existed) reaches the account.
 */
export function markAll() {
  for (const c of COLLECTIONS) {
    if (c.uploadOnFirstSignIn()) mark(c.table, c.read().keys());
  }
}

// ---------------------------------------------------------------------------
// Change tracking
// ---------------------------------------------------------------------------

let applyingRemote = false;

/**
 * Runs `change` without recording it. For changes downloaded from the server, or the local
 * data being cleared: recording them would upload them straight back.
 */
export function withoutTracking(change: () => void) {
  applyingRemote = true;
  try {
    change();
  } finally {
    applyingRemote = false;
  }
}

/**
 * Every change goes through the stores, so comparing each new state with the previous one finds
 * what changed, without touching the code that makes changes. A record's fingerprint is the row
 * it would upload, so a change to anything that doesn't sync (such as updatedAt) is ignored.
 */
for (const c of COLLECTIONS) {
  const cache = new WeakMap<object, string>();
  const fingerprint = (item: unknown, key: string) => {
    if (typeof item !== 'object' || item === null) return JSON.stringify(c.toRow(item, key, ''));
    let print = cache.get(item);
    if (print === undefined) {
      print = JSON.stringify(c.toRow(item, key, ''));
      cache.set(item, print);
    }
    return print;
  };
  const snapshot = () => new Map([...c.read()].map(([key, item]) => [key, fingerprint(item, key)]));

  let previous = snapshot();
  c.subscribe(() => {
    const next = snapshot();
    const before = previous;
    previous = next;
    if (applyingRemote) return;

    const changed: string[] = [];
    for (const key of before.keys()) if (!next.has(key)) changed.push(key);
    for (const [key, print] of next) if (before.get(key) !== print) changed.push(key);
    if (changed.length > 0) mark(c.table, changed);
  });
}
