/**
 * Адреса сторінки з урахуванням base (наприклад, /biomotion-site/ на GitHub Pages).
 * pageUrl('/quiz/?id=x') → '/quiz/?id=x' локально або '/biomotion-site/quiz/?id=x' на Pages.
 */
export const pageUrl = (path: string): string =>
  import.meta.env.BASE_URL.replace(/\/$/, '') + path;
