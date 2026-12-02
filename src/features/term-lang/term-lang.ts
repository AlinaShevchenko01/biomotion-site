/**
 * Мова анатомічних термінів: Українська / Latina / English.
 * Текст питань лишається українським — змінюються лише назви кісток, суглобів і м'язів.
 * Вибір запам'ятовується в браузері й однаковий для всіх тестів.
 */
import type { AnatomyTerm } from '@/services/content.types';
import { escapeHtml } from '@/utils/escape-html';
import { storage } from '@/utils/storage';
import { TERM_MARK } from './term-markup';

export { plainTermText, termIdsInText } from './term-markup';

export type TermLang = 'uk' | 'la' | 'en';

export const TERM_LANGS: { id: TermLang; label: string; short: string }[] = [
  { id: 'uk', label: 'Українська', short: 'Укр' },
  { id: 'la', label: 'Latina', short: 'Lat' },
  { id: 'en', label: 'English', short: 'Eng' },
];

const STORAGE_KEY = 'bm-term-lang';

export function getTermLang(): TermLang {
  const v = storage.get(STORAGE_KEY);
  return v === 'la' || v === 'en' ? v : 'uk';
}

export function setTermLang(lang: TermLang): void {
  storage.set(STORAGE_KEY, lang);
}

const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
const upperFirst = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const span = (lang: 'la' | 'en', text: string) =>
  `<span class="term" lang="${lang}">${escapeHtml(text)}</span>`;

/**
 * HTML тексту питання: у режимі «Українська» — як написано,
 * інакше позначені терміни замінюються назвою з малої літери (вони стоять усередині речення).
 */
export function termTextHtml(
  text: string,
  terms: Record<string, AnatomyTerm>,
  lang: TermLang,
): string {
  let out = '';
  let last = 0;
  for (const m of text.matchAll(TERM_MARK)) {
    out += escapeHtml(text.slice(last, m.index));
    const term = terms[m[1]];
    out +=
      lang === 'uk' || !term
        ? escapeHtml(m[2])
        : span(lang, lowerFirst(term[lang]));
    last = m.index! + m[0].length;
  }
  return out + escapeHtml(text.slice(last));
}

/** Назви кількох структур одним рядком: «Os femoris, tibia і patella» */
function joinNames(names: string[]): string {
  const [first, ...rest] = names;
  const all = [upperFirst(first), ...rest.map(lowerFirst)];
  return all.length > 1
    ? `${all.slice(0, -1).join(', ')} і ${all[all.length - 1]}`
    : all[0];
}

/** HTML варіанта відповіді в обраній мові */
export function termOptionHtml(
  option: string,
  termIds: string[],
  terms: Record<string, AnatomyTerm>,
  lang: TermLang,
): string {
  const found = termIds.map((id) => terms[id]).filter(Boolean);
  if (lang === 'uk' || !found.length || found.length !== termIds.length)
    return escapeHtml(option);
  return span(lang, joinNames(found.map((t) => t[lang])));
}

/** Те саме простим текстом (для підказок і пошуку) */
export function termOptionText(
  option: string,
  termIds: string[],
  terms: Record<string, AnatomyTerm>,
  lang: TermLang,
): string {
  const found = termIds.map((id) => terms[id]).filter(Boolean);
  if (lang === 'uk' || !found.length || found.length !== termIds.length)
    return option;
  return joinNames(found.map((t) => t[lang]));
}

/** Рядок «Українська · Latina · English» для правильної відповіді */
export function termTrioHtml(
  termIds: string[],
  terms: Record<string, AnatomyTerm>,
): string {
  const found = termIds.map((id) => terms[id]).filter(Boolean);
  if (!found.length) return '';
  return found
    .map(
      (t) =>
        `<span>${escapeHtml(t.uk)}</span> · ${span('la', t.la)} · ${span('en', t.en)}`,
    )
    .join('<br />');
}

/**
 * Перемикач мови термінів. Повертає елемент; onChange викликається після збереження вибору.
 */
export function createTermSwitch(
  onChange: (lang: TermLang) => void,
): HTMLElement {
  const wrap = document.createElement('div');
  wrap.className = 'term-switch';
  wrap.innerHTML = `
    <span class="term-switch__label" id="term-switch-label">Назви кісток і м’язів:</span>
    <div class="term-switch__group" role="group" aria-labelledby="term-switch-label">
      ${TERM_LANGS.map(
        (l) =>
          `<button type="button" data-term-lang="${l.id}" lang="${l.id}" aria-label="${l.label}"><span class="term-switch__full">${l.label}</span><span class="term-switch__short" aria-hidden="true">${l.short}</span></button>`,
      ).join('')}
    </div>
    <a class="term-switch__src" href="https://fipat.library.dal.ca/ta2/" target="_blank" rel="noopener"
       title="Латина й англійська — за Terminologia Anatomica, 2-ге видання (FIPAT, 2019)">за TA2</a>`;

  const buttons = Array.from(
    wrap.querySelectorAll<HTMLButtonElement>('[data-term-lang]'),
  );
  const paint = (lang: TermLang) =>
    buttons.forEach((b) =>
      b.setAttribute('aria-pressed', String(b.dataset.termLang === lang)),
    );
  paint(getTermLang());

  buttons.forEach((b) =>
    b.addEventListener('click', () => {
      const lang = b.dataset.termLang as TermLang;
      if (lang === getTermLang()) return;
      setTermLang(lang);
      paint(lang);
      onChange(lang);
    }),
  );
  return wrap;
}
