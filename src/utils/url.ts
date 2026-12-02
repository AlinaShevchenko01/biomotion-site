/**
 * Адреса сторінки з урахуванням base (наприклад, /biomotion-site/ на GitHub Pages).
 * pageUrl('/quiz/x/') → '/quiz/x/' локально або '/biomotion-site/quiz/x/' на Pages.
 */
export const pageUrl = (path: string): string =>
  import.meta.env.BASE_URL.replace(/\/$/, '') + path;
