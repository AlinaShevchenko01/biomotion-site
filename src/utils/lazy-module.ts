import { whenVisible } from './when-visible';

/**
 * Завантажує JS-модуль розділу лише тоді, коли розділ з'являється на екрані.
 * Vite винесе такий модуль в окремий файл, тож він не гальмує першe відкриття сторінки.
 *
 *   lazyModule('#study', () => import('./sections/study/study'), (m) => m.initStudy());
 */
export function lazyModule<M>(
  selector: string,
  load: () => Promise<M>,
  init: (module: M) => void,
): void {
  const el = document.querySelector(selector);
  if (!el) return;
  whenVisible(el, () => {
    load()
      .then(init)
      .catch((err: unknown) => console.error(`[lazyModule] ${selector}`, err));
  });
}
