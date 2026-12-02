import { LAZY_ROOT_MARGIN } from './lazy.config';

/**
 * Викликає callback один раз, коли до елемента лишається 300px (LAZY_ROOT_MARGIN),
 * тобто ще до появи на екрані — без підлагувань.
 * Використовується для лінивого завантаження коду і важких блоків.
 */
export function whenVisible(
  el: Element,
  callback: () => void,
  rootMargin = LAZY_ROOT_MARGIN,
): void {
  if (!('IntersectionObserver' in window)) {
    callback();
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        io.disconnect();
        callback();
      }
    },
    { rootMargin },
  );
  io.observe(el);
}
