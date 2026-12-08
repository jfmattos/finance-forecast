import { supabase } from '@/lib/supabase';
import { getAuth } from '@/store/auth';
import { createPersistentStore } from '@/store/create-store';

import { COLLECTIONS, type Collection, type TableName } from './collections';
import { getOutbox, isPending, withoutTracking } from './outbox';

/**
 * Which account this device's data belongs to, and how far the device has read each table:
 * the newest server `updated_at` it has seen.
 */
export type SyncMeta = { userId: string | null; cursors: Partial<Record<TableName, string>> };

const EMPTY: SyncMeta = { userId: null, cursors: {} };

const meta = createPersistentStore<SyncMeta>('sync-meta', EMPTY, (raw) => ({ ...EMPTY, ...(raw as Partial<SyncMeta>) }));

export const getSyncMeta = meta.get;
export const setSyncMeta = meta.set;

/**
 * `updated_at` is when a write *started*, but it only becomes visible when it commits. A slow
 * write can show up after faster, later ones, with a timestamp older than the cursor. Reading
 * a minute back catches it; rows read twice are applied twice, which changes nothing.
 */
const OVERLAP_MS = 60 * 1000;
/** PostgREST returns at most 1000 rows per request */
const PAGE_SIZE = 1000;

function since(timestamp: string | undefined) {
  return timestamp ? new Date(new Date(timestamp).getTime() - OVERLAP_MS).toISOString() : null;
}

async function fetchChanged(table: TableName, after: string | null) {
  const rows: { updated_at: string }[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    let query = supabase
      .from(table)
      .select('*')
      .order('updated_at')
      .range(from, from + PAGE_SIZE - 1);
    if (after) query = query.gt('updated_at', after);
    const { data, error } = await query;
    if (error) throw error;
    rows.push(...(data as { updated_at: string }[]));
    if (data.length < PAGE_SIZE) return rows;
  }
}

/**
 * Downloads what changed on the server since the last pull and applies it to this device. A
 * record with a change still waiting in the outbox is skipped: the local change is newer, and
 * the next push sends it, so local edits are never overwritten by an older server copy.
 */
export async function pull(userId: string) {
  const downloaded: { c: Collection; rows: { updated_at: string }[] }[] = [];
  for (const c of COLLECTIONS) {
    downloaded.push({ c, rows: await fetchChanged(c.table, since(meta.get().cursors[c.table])) });
  }

  // Signed out while downloading: these rows must not land in the cleared stores
  if (getAuth().userId !== userId || meta.get().userId !== userId) return;

  // Read the outbox only now: anything that changed while downloading is protected too
  const pending = getOutbox();
  const cursors = { ...meta.get().cursors };
  withoutTracking(() => {
    for (const { c, rows } of downloaded) {
      if (rows.length === 0) continue;
      c.apply(rows as never, (key) => isPending(pending, c.table, key));
      cursors[c.table] = rows.reduce((latest, row) => (row.updated_at > latest ? row.updated_at : latest), cursors[c.table] ?? '');
    }
  });
  meta.set({ userId, cursors });
}
