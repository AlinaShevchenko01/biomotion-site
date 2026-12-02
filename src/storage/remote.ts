/**
 * Віддалене сховище (сервер). Без входу в акаунт адаптера немає — дані живуть лише в браузері,
 * а зміни накопичуються у «вихідних» і не губляться.
 *
 * Після входу account.ts викликає setRemote(supabaseRemote(...)) з supabase-remote.ts,
 * після виходу — setRemote(null). Таблиці на сервері описано в supabase/migrations.
 */
import type { StoredRecord } from './local-store';

export interface RemoteAdapter {
  /**
   * Записи, які сервер отримав після since (або всі, якщо since = null).
   * cursor — позначка часу сервера, з якої почати наступного разу (годинник пристрою може відставати).
   */
  pull(
    store: string,
    since: string | null,
  ): Promise<{ records: StoredRecord<unknown>[]; cursor: string | null }>;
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
