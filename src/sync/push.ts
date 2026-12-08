import { supabase } from '@/lib/supabase';

import { COLLECTIONS } from './collections';
import { clearSent, getOutbox } from './outbox';

/** Rows per request, so a first upload of years of entries doesn't make one huge request */
const CHUNK = 500;

function chunks<T>(items: T[]) {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += CHUNK) out.push(items.slice(i, i + CHUNK));
  return out;
}

/**
 * Uploads everything in the outbox, then clears what was sent. Throws if the server refuses or
 * can't be reached; the outbox is untouched then, so the next attempt sends it all again. Every
 * write is an upsert or a "set deleted_at", so sending the same change twice is harmless.
 */
export async function push(userId: string) {
  const sent = getOutbox();

  for (const c of COLLECTIONS) {
    const keys = Object.keys(sent.changes[c.table] ?? {});
    if (keys.length === 0) continue;
    const local = c.read();

    const rows = [];
    const deleted: string[] = [];
    for (const key of keys) {
      const item = local.get(key);
      if (item !== undefined) rows.push(c.toRow(item, key, userId));
      else if (c.removed.soft) deleted.push(key);
      else rows.push(c.removed.toRow(key, userId));
    }

    for (const part of chunks(rows)) {
      // The generic collection loses the per-table row type; each collection builds its own rows
      const { error } = await supabase.from(c.table).upsert(part as never, { onConflict: c.conflict });
      if (error) throw error;
    }
    if (c.removed.soft) {
      for (const part of chunks(deleted)) {
        // A soft delete, so other devices learn about it. A record that never reached the
        // server matches no row, which is fine
        const { error } = await supabase
          .from(c.table)
          .update({ deleted_at: new Date().toISOString() } as never)
          .in(c.removed.keyColumn, part)
          .is('deleted_at', null);
        if (error) throw error;
      }
    }
  }

  clearSent(sent);
}
