/**
 * Локальне сховище даних користувача (localStorage) з журналом змін для синхронізації.
 *
 * Кожен запис має updatedAt. Зміни, які ще не відправлені на сервер, лежать у «вихідних» (outbox).
 * Коли з'явиться Supabase, sync.ts відправить вихідні і забере нове з сервера —
 * сторінки цього не помічають, вони завжди читають локальну копію (швидко і працює без інтернету).
 */
import { storage } from '@/utils/storage';

export interface StoredRecord<T> {
  id: string;
  data: T;
  /** Час останньої зміни (ISO). При конфлікті перемагає новіший запис */
  updatedAt: string;
}

interface StoreState<T> {
  records: Record<string, StoredRecord<T>>;
  /** id записів, змінених локально і ще не відправлених на сервер */
  outbox: string[];
  /** Коли востаннє забирали зміни з сервера */
  pulledAt: string | null;
}

export interface LocalStore<T> {
  readonly name: string;
  get(id: string): T | undefined;
  all(): Record<string, T>;
  put(id: string, data: T): void;
  /** Для синхронізації */
  pending(): StoredRecord<T>[];
  markSent(ids: string[]): void;
  /** Злити записи з сервера: перемагає новіший updatedAt */
  merge(remote: StoredRecord<T>[], pulledAt: string): number;
  pulledAt(): string | null;
  /** Усі записи разом із часом зміни — для резервної копії */
  records(): StoredRecord<T>[];
  /**
   * Додати записи з резервної копії: перемагає новіший updatedAt.
   * На відміну від merge, вони стають «вихідними» — сервер їх ще не бачив.
   */
  importRecords(records: StoredRecord<T>[]): number;
  /** Стерти все локально (після виходу з акаунта: дані лишаються на сервері) */
  clear(): void;
}

const PREFIX = 'bm-store:';
/** Подія для сторінок: дані в сховищі змінилися (наприклад, прийшли з сервера) */
export const STORE_CHANGED = 'bm:store-changed';

export function createStore<T>(name: string): LocalStore<T> {
  const key = PREFIX + name;
  const empty = (): StoreState<T> => ({
    records: {},
    outbox: [],
    pulledAt: null,
  });

  const read = (): StoreState<T> => {
    try {
      return {
        ...empty(),
        ...(JSON.parse(storage.get(key) ?? 'null') as StoreState<T> | null),
      };
    } catch {
      return empty();
    }
  };
  const write = (s: StoreState<T>) => storage.set(key, JSON.stringify(s));

  return {
    name,
    get: (id) => read().records[id]?.data,
    all: () =>
      Object.fromEntries(
        Object.values(read().records).map((r) => [r.id, r.data]),
      ),
    put(id, data) {
      const s = read();
      s.records[id] = { id, data, updatedAt: new Date().toISOString() };
      if (!s.outbox.includes(id)) s.outbox.push(id);
      write(s);
      window.dispatchEvent(
        new CustomEvent(STORE_CHANGED, {
          detail: { store: name, local: true },
        }),
      );
    },
    pending() {
      const s = read();
      return s.outbox.map((id) => s.records[id]).filter(Boolean);
    },
    markSent(ids) {
      const s = read();
      s.outbox = s.outbox.filter((id) => !ids.includes(id));
      write(s);
    },
    merge(remote, pulledAt) {
      const s = read();
      let changed = 0;
      remote.forEach((r) => {
        const mine = s.records[r.id];
        if (!mine || mine.updatedAt < r.updatedAt) {
          s.records[r.id] = r;
          s.outbox = s.outbox.filter((id) => id !== r.id);
          changed++;
        }
      });
      s.pulledAt = pulledAt;
      write(s);
      if (changed)
        window.dispatchEvent(
          new CustomEvent(STORE_CHANGED, {
            detail: { store: name, local: false },
          }),
        );
      return changed;
    },
    pulledAt: () => read().pulledAt,
    records: () => Object.values(read().records),
    importRecords(incoming) {
      const s = read();
      let changed = 0;
      incoming.forEach((r) => {
        if (!r || typeof r.id !== 'string' || typeof r.updatedAt !== 'string')
          return;
        const mine = s.records[r.id];
        if (!mine || mine.updatedAt < r.updatedAt) {
          s.records[r.id] = { id: r.id, data: r.data, updatedAt: r.updatedAt };
          if (!s.outbox.includes(r.id)) s.outbox.push(r.id);
          changed++;
        }
      });
      if (!changed) return 0;
      write(s);
      window.dispatchEvent(
        new CustomEvent(STORE_CHANGED, {
          detail: { store: name, local: true },
        }),
      );
      return changed;
    },
    clear() {
      storage.remove(key);
      window.dispatchEvent(
        new CustomEvent(STORE_CHANGED, {
          detail: { store: name, local: false },
        }),
      );
    },
  };
}
