import { qsa } from './qs';
import { whenVisible } from './when-visible';

/**
 * Картинки:
 *  - звичайні <img> отримують loading="lazy" і decoding="async", якщо в них немає fetchpriority="high"
 *    (першу велику картинку на екрані позначайте fetchpriority="high");
 *  - фони з data-bg="url" підвантажуються лише коли блок біля екрана.
 */
export function initLazyImages(root: ParentNode = document): void {
  qsa<HTMLImageElement>('img:not([loading])', root).forEach((img) => {
    if (img.getAttribute('fetchpriority') === 'high') return;
    img.loading = 'lazy';
    img.decoding = 'async';
  });

  qsa<HTMLElement>('[data-bg]', root).forEach((el) =>
    whenVisible(el, () => {
      el.style.backgroundImage = `url("${el.dataset.bg}")`;
      el.removeAttribute('data-bg');
    }),
  );
}
