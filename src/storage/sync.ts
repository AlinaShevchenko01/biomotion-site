/**
 * Обмін даними між браузером і сервером.
 * 1) відправляє локальні зміни з «вихідних»;  2) забирає нове з сервера і зливає (новіший запис перемагає).
 * Запускається: при відкритті сторінки, після кожної зміни (з паузою), при поверненні інтернету,
 * при поверненні на вкладку і при підключенні сервера (вхід в акаунт).
 * Без сервера нічого не робить — дані просто лишаються локально.
 */
import { STORE_CHANGED, type LocalStore } from './local-store';
import { getRemote, onRemoteChange } from './remote';

const stores = new Set<LocalStore<unknown>>();
let running: Promise<void> | null = null;
let timer = 0;

export function registerStore<T>(store: LocalStore<T>): LocalStore<T> {
  stores.add(store as LocalStore<unknown>);
  return store;
}

async function syncStore(store: LocalStore<unknown>): Promise<void> {
  const remote = getRemote();
  if (!remote) return;
  const pending = store.pending();
  if (pending.length) {
    await remote.push(store.name, pending);
    store.markSent(pending.map((r) => r.id));
  }
  const since = store.pulledAt();
  const { records, cursor } = await remote.pull(store.name, since);
  store.merge(records, cursor ?? since ?? '');
}

/** Синхронізувати всі сховища. Повторні виклики під час роботи чекають на поточний обмін */
export function syncNow(): Promise<void> {
  if (!getRemote() || !navigator.onLine) return Promise.resolve();
  running ??= Promise.all([...stores].map(syncStore))
    .then(() => undefined)
    .catch((err: unknown) =>
      console.warn('[sync] не вдалося, спробуємо пізніше', err),
    )
    .finally(() => (running = null));
  return running;
}

const syncSoon = () => {
  window.clearTimeout(timer);
  timer = window.setTimeout(() => void syncNow(), 2000);
};

let started = false;
export function initSync(): void {
  if (started) return;
  started = true;
  window.addEventListener(STORE_CHANGED, (e) => {
    if ((e as CustomEvent<{ local: boolean }>).detail.local) syncSoon();
  });
  window.addEventListener('online', () => void syncNow());
  document.addEventListener(
    'visibilitychange',
    () => document.visibilityState === 'visible' && void syncNow(),
  );
  onRemoteChange(() => void syncNow());
  void syncNow();
}
