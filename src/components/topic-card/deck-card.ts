import { pageUrl } from '@/utils/url';
import {
  LEVEL_CLASS,
  LEVEL_LABELS,
  type DeckMeta,
} from '@/services/content.types';
import type { DeckProgress } from '@/features/spaced-repetition/spaced-repetition';
import { cardCover } from './card-cover';
import { escapeHtml } from '@/utils/escape-html';
import { pluralUk } from '@/utils/plural-uk';

/** Адреса сторінки колоди */
export const deckUrl = (id: string) =>
  pageUrl(`/deck/?id=${encodeURIComponent(id)}`);

const pct = (n: number, total: number) =>
  `${total ? Math.round((n / total) * 100) : 0}%`;

/** Картка колоди: скільки вивчено / вчу / нових і що робити далі. */
export function renderDeckCard(meta: DeckMeta, p: DeckProgress): HTMLElement {
  const card = document.createElement('article');
  card.className = 'qcard deck';
  card.dataset.topic = meta.topicId;
  card.dataset.level = meta.level;
  card.dataset.deckId = meta.id;

  const href = deckUrl(meta.id);
  const foot =
    p.fresh === p.total
      ? `<span class="status st-new">Нова колода</span><a class="btn btn--green btn--sm" href="${href}">Почати →</a>`
      : p.due > 0
        ? `<span class="status st-due">${p.due} на повторення</span><a class="btn btn--primary btn--sm" href="${href}">Повторити →</a>`
        : p.fresh > 0
          ? `<span class="status st-new">${p.fresh} ${pluralUk(p.fresh, ['нова', 'нові', 'нових'])}</span><a class="btn btn--primary btn--sm" href="${href}">Вчити далі →</a>`
          : `<span class="status st-done">✓ Усе повторено</span><a class="btn btn--outline btn--sm" href="${href}">Гортати</a>`;

  card.innerHTML = `
    <div class="qcard-top">
      ${cardCover(meta)}
      <span class="lvl ${LEVEL_CLASS[meta.level]}">${LEVEL_LABELS[meta.level]}</span>
    </div>
    <h3><a class="qcard-link" href="${href}">${escapeHtml(meta.title)}</a></h3>
    <p>${escapeHtml(meta.description)}</p>
    <ul class="qmeta">
      <li>${p.total} ${pluralUk(p.total, ['картка', 'картки', 'карток'])}</li>
      <li>${p.fresh} ${pluralUk(p.fresh, ['нова', 'нові', 'нових'])}</li>
    </ul>
    <div class="dbar" title="Вивчено ${p.learned}, вчу ${p.learning}, нових ${p.fresh}"><i class="d-l" style="--v:${pct(p.learned, p.total)}"></i><i class="d-g" style="--v:${pct(p.learning, p.total)}"></i></div>
    <ul class="dlegend"><li class="k-l">${p.learned} вивчено</li><li class="k-g">${p.learning} вчу</li></ul>
    <div class="qcard-foot">${foot}</div>`;
  return card;
}
