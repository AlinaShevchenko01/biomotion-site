import { en } from './en';
import { storage } from '@/utils/storage';

export type Lang = 'uk' | 'en';

const STORAGE_KEY = 'bm-lang';
const dictionaries: Record<Exclude<Lang, 'uk'>, Record<string, string>> = {
  en,
};

let textNodes: HTMLElement[] = [];
let htmlNodes: HTMLElement[] = [];
let titles: Record<Lang, string>;

export function setLang(lang: Lang): void {
  const dict = lang === 'uk' ? null : dictionaries[lang];

  textNodes.forEach((el) => {
    const t = dict?.[el.dataset.i18n ?? ''];
    el.textContent = t ?? el.dataset.uk ?? '';
  });
  htmlNodes.forEach((el) => {
    const t = dict?.[el.dataset.i18nHtml ?? ''];
    el.innerHTML = t ?? el.dataset.ukHtml ?? '';
  });

  document.documentElement.lang = lang;
  document.title = titles[lang];
  document
    .querySelectorAll<HTMLButtonElement>('.lang-switch button')
    .forEach((b) =>
      b.setAttribute('aria-pressed', String(b.dataset.lang === lang)),
    );

  storage.set(STORAGE_KEY, lang);
}

export function initI18n(): void {
  textNodes = Array.from(document.querySelectorAll<HTMLElement>('[data-i18n]'));
  htmlNodes = Array.from(
    document.querySelectorAll<HTMLElement>('[data-i18n-html]'),
  );
  // запам'ятовуємо українські тексти, щоб повертатися до них
  textNodes.forEach((el) => (el.dataset.uk = el.textContent ?? ''));
  htmlNodes.forEach((el) => (el.dataset.ukHtml = el.innerHTML));

  titles = {
    uk: document.title,
    en: document.body.dataset.titleEn ?? document.title,
  };

  document
    .querySelectorAll<HTMLButtonElement>('.lang-switch button')
    .forEach((b) =>
      b.addEventListener('click', () =>
        setLang(b.dataset.lang === 'en' ? 'en' : 'uk'),
      ),
    );

  if (storage.get(STORAGE_KEY) === 'en') setLang('en');
}
