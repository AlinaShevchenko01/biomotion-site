/**
 * Завантаження 3D «на вимогу».
 * Сторінка спершу показує картинку-прев'ю, а three.js (≈170 КБ gzip) і файли .glb
 * вантажаться після кнопки «Відкрити 3D-модель». На комп'ютері з нормальним з'єднанням
 * усе це тихо довантажується у фоні, коли сторінка вже завантажилась і браузер вільний,
 * тож кнопка відкриває модель одразу. На телефоні й планшеті у фоні не вантажиться нічого —
 * щоб не витрачати мобільний трафік.
 * Файл не імпортує three.js: його можна підключати до сторінки без шкоди для швидкості.
 */

type SceneModule = typeof import('./scene');

let sceneModule: Promise<SceneModule> | null = null;

/** Модуль сцени з three.js — вантажиться один раз */
export const loadSceneModule = (): Promise<SceneModule> =>
  (sceneModule ??= import('./scene').catch((e: unknown) => {
    sceneModule = null; // наступна спроба (знову кнопка) завантажить заново
    throw e;
  }));

interface FileEntry {
  loaded: number;
  total: number;
  data: Promise<ArrayBuffer>;
  listeners: Set<(share: number) => void>;
}

const files = new Map<string, FileEntry>();

/**
 * Файл моделі в пам'яті. Один запит на адресу: якщо фонове завантаження вже йде,
 * кнопка просто чекає на нього і показує, скільки лишилось.
 */
export function modelFile(
  url: string,
  onProgress?: (share: number) => void,
): Promise<ArrayBuffer> {
  let entry = files.get(url);
  if (!entry) {
    const e: FileEntry = {
      loaded: 0,
      total: 0,
      listeners: new Set(),
      data: Promise.resolve(new ArrayBuffer(0)),
    };
    e.data = download(url, e).catch((err: unknown) => {
      files.delete(url);
      throw err;
    });
    files.set(url, e);
    entry = e;
  }
  if (onProgress) {
    const e = entry;
    if (e.total) onProgress(e.loaded / e.total);
    e.listeners.add(onProgress);
    void e.data.finally(() => e.listeners.delete(onProgress)).catch(() => {});
  }
  return entry.data;
}

async function download(url: string, e: FileEntry): Promise<ArrayBuffer> {
  const res = await fetch(url);
  if (!res.ok || !res.body) throw new Error(`${res.status} ${url}`);
  // Content-Length є, лише коли сервер не стискає файл на льоту
  e.total = Number(res.headers.get('content-length')) || 0;
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    e.loaded += value.length;
    if (e.total) e.listeners.forEach((l) => l(Math.min(e.loaded / e.total, 1)));
  }
  const out = new Uint8Array(e.loaded);
  let at = 0;
  for (const c of chunks) {
    out.set(c, at);
    at += c.length;
  }
  return out.buffer;
}

interface NetworkInformation {
  saveData?: boolean;
  effectiveType?: string;
}

/**
 * Чи можна вантажити 3D у фоні без натискання:
 * лише комп'ютер (миша), без режиму економії трафіку і не на повільному з'єднанні.
 */
export function canPreload(): boolean {
  const c = (navigator as Navigator & { connection?: NetworkInformation })
    .connection;
  if (c?.saveData) return false;
  if (c?.effectiveType && c.effectiveType !== '4g') return false;
  // телефони й планшети — лише з кнопки
  return !matchMedia('(hover: none), (pointer: coarse)').matches;
}

/** Викликає fn, коли сторінка повністю завантажилась і браузер нічим не зайнятий */
export function whenIdle(fn: () => void): void {
  const idle = () =>
    'requestIdleCallback' in window
      ? requestIdleCallback(() => fn(), { timeout: 5000 })
      : setTimeout(fn, 2000);
  if (document.readyState === 'complete') idle();
  else addEventListener('load', idle, { once: true });
}

/** Фонове довантаження: спершу three.js, потім файли моделі по черзі */
export async function preload(urls: string[]): Promise<void> {
  try {
    await loadSceneModule();
    for (const url of urls) await modelFile(url);
  } catch {
    // не вдалося — нічого страшного, кнопка спробує ще раз
  }
}

/** Чи можна взагалі малювати 3D у цьому браузері */
export function webglAvailable(): boolean {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') ?? c.getContext('webgl'));
  } catch {
    return false;
  }
}
