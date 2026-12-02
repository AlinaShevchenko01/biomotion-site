/**
 * Віддалене сховище (сервер). Поки бекенду немає, адаптера немає — дані живуть лише в браузері,
 * а зміни накопичуються у «вихідних» і не губляться.
 *
 * Коли підключимо Supabase — створіть таблицю на кожне сховище (quiz_attempts, card_reviews, review_days)
 * з колонками: user_id uuid, id text, data jsonb, updated_at timestamptz, primary key (user_id, id),
 * увімкніть RLS «user_id = auth.uid()» і викличте setRemote(supabaseRemote) після входу:
 *
 *   const supabaseRemote: RemoteAdapter = {
 *     async pull(store, since) {
 *       let q = supabase.from(store).select('id, data, updatedAt:updated_at');
 *       if (since) q = q.gt('updated_at', since);
 *       const { data, error } = await q;
 *       if (error) throw error;
 *       return data;
 *     },
 *     async push(store, records) {
 *       const { error } = await supabase.from(store).upsert(
 *         records.map((r) => ({ id: r.id, data: r.data, updated_at: r.updatedAt })),
 *       );
 *       if (error) throw error;
 *     },
 *   };
 */
import type { StoredRecord } from './local-store';

export interface RemoteAdapter {
  /** Записи, змінені на сервері після since (або всі, якщо since = null) */
  pull(store: string, since: string | null): Promise<StoredRecord<unknown>[]>;
  /** Зберегти записи на сервері (insert або update за id) */
  push(store: string, records: StoredRecord<unknown>[]): Promise<void>;
}

let current: RemoteAdapter | null = null;
const listeners = new Set<() => void>();

export const getRemote = () => current;

/** Підключити сервер (після входу) або відключити (null — після виходу) */
export function setRemote(adapter: RemoteAdapter | null): void {
  current = adapter;
  listeners.forEach((fn) => fn());
}

export const onRemoteChange = (fn: () => void) => listeners.add(fn);
