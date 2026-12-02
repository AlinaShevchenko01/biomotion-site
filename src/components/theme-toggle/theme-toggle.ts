/**
 * Перемикач світлої і темної теми в шапці.
 * Світла — за замовчуванням; вибір зберігається в localStorage ('bm-theme').
 * Ранній скрипт у components/head/head.html ставить тему ще до першого малювання,
 * щоб темна сторінка не «блимала» білим.
 */
import { storage } from '@/utils/storage';

export type Theme = 'light' | 'dark';

const STORAGE_KEY = 'bm-theme';
const LABELS = {
  uk: { dark: 'Увімкнути темну тему', light: 'Увімкнути світлу тему' },
  en: { dark: 'Switch to dark theme', light: 'Switch to light theme' },
};

export function getTheme(): Theme {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}

function applyTheme(theme: Theme): void {
  const root = document.documentElement;
  if (theme === 'dark') root.dataset.theme = 'dark';
  else delete root.dataset.theme;
  storage.set(STORAGE_KEY, theme);
  syncButtons();
  document.dispatchEvent(new CustomEvent('bm:theme', { detail: theme }));
}

function syncButtons(): void {
  const theme = getTheme();
  const lang = document.documentElement.lang === 'en' ? 'en' : 'uk';
  // підпис кнопки — дія, яку вона зробить
  const label = LABELS[lang][theme === 'dark' ? 'light' : 'dark'];
  document
    .querySelectorAll<HTMLButtonElement>('[data-theme-toggle]')
    .forEach((b) => {
      b.setAttribute('aria-pressed', String(theme === 'dark'));
      b.setAttribute('aria-label', label);
      b.title = label;
    });
}

export function initThemeToggle(): void {
  document
    .querySelectorAll<HTMLButtonElement>('[data-theme-toggle]')
    .forEach((b) =>
      b.addEventListener('click', () =>
        applyTheme(getTheme() === 'dark' ? 'light' : 'dark'),
      ),
    );
  // підписи перекладаються разом зі зміною мови
  new MutationObserver(syncButtons).observe(document.documentElement, {
    attributeFilter: ['lang'],
  });
  syncButtons();
}
