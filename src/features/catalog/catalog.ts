/**
 * Каталог (тести, колоди, пізніше статті): фільтри за темою і рівнем, пошук, показ по 6 і «Показати ще».
 * Кнопки фільтрів будуються з даних: з'являється тема чи рівень лише тоді, коли в них щось є.
 *
 * Розмітка секції (див. pages/quizzes/sections/catalog/catalog.html):
 *   [data-catalog-filters]  [data-catalog-count]  [data-catalog-grid]  [data-catalog-empty]  [data-catalog-more]
 */
import {
  LEVEL_LABELS,
  type CatalogItem,
  type Level,
  type Topic,
} from '@/services/content.types';
import { escapeHtml } from '@/utils/escape-html';
import { pluralUk } from '@/utils/plural-uk';
import { qs, qsa } from '@/utils/qs';

export const PAGE_SIZE = 6;

export interface CatalogFilter {
  topic: string | 'all';
  level: Level | 'all';
  query: string;
}

export interface CatalogOptions<T extends CatalogItem> {
  root: HTMLElement;
  items: T[];
  topics: Topic[];
  renderCard: (item: T, topic?: Topic) => HTMLElement;
  /** Слово для лічильника: ['тест', 'тести', 'тестів'] */
  noun: [string, string, string];
  search?: HTMLInputElement | null;
  pageSize?: number;
}

export interface CatalogController {
  setFilter(patch: Partial<CatalogFilter>): void;
}

/** Пошук без різниці у регістрі, апострофах (’ ʼ ') і літерах ё/е */
const normalize = (s: string) =>
  s.toLowerCase().replace(/[’ʼ`]/g, "'").replace(/ё/g, 'е').trim();

export function initCatalog<T extends CatalogItem>(
  o: CatalogOptions<T>,
): CatalogController {
  const pageSize = o.pageSize ?? PAGE_SIZE;
  const grid = qs('[data-catalog-grid]', o.root)!;
  const count = qs('[data-catalog-count]', o.root);
  const empty = qs('[data-catalog-empty]', o.root);
  const more = qs<HTMLButtonElement>('[data-catalog-more]', o.root);
  const filtersBox = qs('[data-catalog-filters]', o.root);

  const topicTitle = new Map(o.topics.map((t) => [t.id, t.title]));
  const haystack = new Map(
    o.items.map((i) => [
      i,
      normalize(
        `${i.title} ${i.description} ${topicTitle.get(i.topicId) ?? ''} ${i.tags.join(' ')}`,
      ),
    ]),
  );

  const filter: CatalogFilter = { topic: 'all', level: 'all', query: '' };
  let list: T[] = o.items;
  let shown = 0;

  const matches = (i: T) =>
    (filter.topic === 'all' || i.topicId === filter.topic) &&
    (filter.level === 'all' || i.level === filter.level) &&
    // кожне слово запиту має знайтися в назві, описі, темі або тегах — у будь-якому порядку
    filter.query
      .split(/\s+/)
      .filter(Boolean)
      .every((word) => haystack.get(i)!.includes(word));

  const append = (n: number, animate: boolean) => {
    const frag = document.createDocumentFragment();
    list.slice(shown, shown + n).forEach((item) => {
      const card = o.renderCard(
        item,
        o.topics.find((t) => t.id === item.topicId),
      );
      if (animate) card.classList.add('is-new');
      frag.append(card);
    });
    grid.append(frag);
    shown = Math.min(shown + n, list.length);
    if (more) {
      const left = list.length - shown;
      more.hidden = left <= 0;
      more.textContent = `Показати ще ${Math.min(left, pageSize)}`;
    }
  };

  const render = () => {
    list = o.items.filter(matches);
    grid.innerHTML = '';
    shown = 0;
    if (count)
      count.textContent = `${list.length} ${pluralUk(list.length, o.noun)}`;
    if (empty) empty.hidden = list.length > 0;
    append(pageSize, false);
    syncChips();
  };

  // ── кнопки фільтрів з даних ──
  const chip = (group: string, value: string, label: string, n: number) =>
    `<button type="button" class="chip${group === 'level' ? ' chip-sm' : ''}" data-filter="${group}" data-value="${escapeHtml(value)}" aria-pressed="false">${escapeHtml(label)}${n ? ` <span>${n}</span>` : ''}</button>`;

  const syncChips = () =>
    qsa<HTMLButtonElement>('[data-filter]', filtersBox ?? undefined).forEach(
      (b) => {
        const group = b.dataset.filter as 'topic' | 'level';
        b.setAttribute(
          'aria-pressed',
          String(filter[group] === b.dataset.value),
        );
      },
    );

  if (filtersBox) {
    const topics = o.topics.filter((t) =>
      o.items.some((i) => i.topicId === t.id),
    );
    const levels = (Object.keys(LEVEL_LABELS) as Level[]).filter((l) =>
      o.items.some((i) => i.level === l),
    );
    filtersBox.innerHTML = `
      <div class="chips" role="group" aria-label="Тема">
        ${chip('topic', 'all', 'Усі', o.items.length)}
        ${topics.map((t) => chip('topic', t.id, t.title, o.items.filter((i) => i.topicId === t.id).length)).join('')}
      </div>
      <div class="chips chips-lvl" role="group" aria-label="Рівень">
        ${chip('level', 'all', 'Будь-який рівень', 0)}
        ${levels.map((l) => chip('level', l, LEVEL_LABELS[l], 0)).join('')}
      </div>`;
    filtersBox.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLButtonElement>(
        '[data-filter]',
      );
      if (!b) return;
      const group = b.dataset.filter as 'topic' | 'level';
      (filter as unknown as Record<string, string>)[group] = b.dataset.value!;
      render();
    });
  }

  o.search?.addEventListener('input', () => {
    filter.query = normalize(o.search!.value);
    render();
  });
  more?.addEventListener('click', () => append(pageSize, true));
  render();

  return {
    setFilter(patch) {
      Object.assign(filter, patch);
      if (patch.query !== undefined) filter.query = normalize(patch.query);
      render();
    },
  };
}
