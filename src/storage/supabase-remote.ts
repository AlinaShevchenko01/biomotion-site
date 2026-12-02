/**
 * Обмін прогресом із Supabase: таблиця на кожне сховище (supabase/migrations, розділ «Дані користувача»).
 * Сервер сам ставить user_id і synced_at і не дає старішому запису перезаписати новіший.
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import type { StoredRecord } from './local-store';
import type { RemoteAdapter } from './remote';

const PAGE = 1000;
const CHUNK = 500;
/**
 * Запас при повторному запиті: запис, збережений паралельно з попереднім обміном,
 * міг отримати трохи ранішу позначку часу. Повтори безпечні — злиття бере новіший запис.
 */
const OVERLAP_MS = 2 * 60 * 1000;

interface Row {
  id: string;
  data: unknown;
  updated_at: string;
  synced_at: string;
}

export function supabaseRemote(
  db: SupabaseClient,
  userId: string,
): RemoteAdapter {
  return {
    async pull(store, since) {
      const records: StoredRecord<unknown>[] = [];
      let cursor = since;
      const from = since
        ? new Date(new Date(since).getTime() - OVERLAP_MS).toISOString()
        : null;
      for (let offset = 0; ; offset += PAGE) {
        let q = db
          .from(store)
          .select('id, data, updated_at, synced_at')
          .order('synced_at')
          .order('id')
          .range(offset, offset + PAGE - 1);
        if (from) q = q.gt('synced_at', from);
        const { data, error } = await q;
        if (error) throw error;
        (data as Row[]).forEach((r) => {
          records.push({ id: r.id, data: r.data, updatedAt: r.updated_at });
          if (!cursor || r.synced_at > cursor) cursor = r.synced_at;
        });
        if (data.length < PAGE) break;
      }
      return { records, cursor };
    },

    async push(store, records) {
      for (let i = 0; i < records.length; i += CHUNK) {
        const { error } = await db.from(store).upsert(
          records.slice(i, i + CHUNK).map((r) => ({
            user_id: userId,
            id: r.id,
            data: r.data,
            updated_at: r.updatedAt,
          })),
          { onConflict: 'user_id,id' },
        );
        if (error) throw error;
      }
    },
  };
}
