/**
 * Фільтр каталогу (квізи, колоди флеш-карток):
 * розділ + рівень + пошук. Розмітка — у components/filters.
 */
export interface CatalogFilterOptions {
  /** Картки, які фільтруємо (мають data-cat і data-level) */
  cards: string;
  /** Блоки-розділи, які ховаються, якщо в них нічого не лишилось */
  sections: string;
  /** Поле пошуку */
  search?: string;
  /** Повідомлення «нічого не знайдено» */
  empty?: string;
}

interface State {
  cat: string;
  level: string;
  q: string;
}

export function initCatalogFilter(opts: CatalogFilterOptions): void {
  const cards = Array.from(document.querySelectorAll<HTMLElement>(opts.cards));
  const sections = Array.from(
    document.querySelectorAll<HTMLElement>(opts.sections),
  );
  const empty = opts.empty
    ? document.querySelector<HTMLElement>(opts.empty)
    : null;
  const search = opts.search
    ? document.querySelector<HTMLInputElement>(opts.search)
    : null;
  const state: State = { cat: 'all', level: 'all', q: '' };

  const apply = () => {
    let shown = 0;
    cards.forEach((card) => {
      const ok =
        (state.cat === 'all' || card.dataset.cat === state.cat) &&
        (state.level === 'all' || card.dataset.level === state.level) &&
        (!state.q || (card.textContent ?? '').toLowerCase().includes(state.q));
      card.hidden = !ok;
      if (ok) shown++;
    });
    sections.forEach((s) => {
      s.hidden = !s.querySelector(`${opts.cards}:not([hidden])`);
    });
    if (empty) empty.hidden = shown > 0;
  };

  const bindGroup = (selector: string, key: 'cat' | 'level') => {
    const buttons = Array.from(
      document.querySelectorAll<HTMLButtonElement>(selector),
    );
    buttons.forEach((b) =>
      b.addEventListener('click', () => {
        buttons.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
        state[key] = b.dataset.value ?? 'all';
        apply();
      }),
    );
  };

  bindGroup('[data-filter-cat]', 'cat');
  bindGroup('[data-filter-level]', 'level');
  search?.addEventListener('input', () => {
    state.q = search.value.trim().toLowerCase();
    apply();
  });
}
