/** Значення параметра з адреси сторінки: /quiz/?id=abc → queryParam('id') === 'abc' */
export const queryParam = (name: string): string | null =>
  new URLSearchParams(location.search).get(name);

/**
 * id запису зі сторінки тесту, статті тощо.
 * Нова адреса: /quiz/skeleton-overview/ (окрема сторінка для пошуковиків);
 * стара адреса /quiz/?id=skeleton-overview теж працює.
 */
export const pageId = (): string => {
  const fromQuery = queryParam('id');
  if (fromQuery) return fromQuery;
  // /biomotion-site/quiz/abc/ → ['quiz', 'abc'] (base сайту відрізаємо)
  const parts = location.pathname
    .slice(import.meta.env.BASE_URL.length - 1)
    .split('/')
    .filter(Boolean);
  return parts.length >= 2 ? decodeURIComponent(parts[1]) : '';
};

/**
 * Заголовок вкладки для запису. Зібрані сторінки /quiz/<id>/ вже мають готовий <title> для пошуковиків,
 * тож скрипт його не чіпає; змінює лише для старих адрес ?id= і в режимі розробки.
 */
export const setItemTitle = (title: string): void => {
  if (queryParam('id') || import.meta.env.DEV) document.title = title;
};
