import { pageUrl } from '@/utils/url';
import {
  LEVEL_CLASS,
  LEVEL_LABELS,
  type AtlasMeta,
} from '@/services/content.types';
import type { AtlasResult } from '@/services/progress.service';
import { escapeHtml } from '@/utils/escape-html';
import { pluralUk } from '@/utils/plural-uk';
import { cardCover } from './card-cover';

/** Адреса сторінки атласу */
export const atlasUrl = (id: string) =>
  pageUrl(`/atlas-task/?id=${encodeURIComponent(id)}`);

/** Картка атласу для переліку: скільки структур знайти і останній результат. */
export function renderAtlasCard(
  meta: AtlasMeta,
  result?: AtlasResult | null,
): HTMLElement {
  const card = document.createElement('article');
  card.className = 'qcard';
  card.dataset.topic = meta.topicId;
  card.dataset.level = meta.level;

  const href = atlasUrl(meta.id);
  const percent = result
    ? Math.round((result.correct / result.total) * 100)
    : null;
  const bar =
    percent === null
      ? '<div class="qbar empty"></div>'
      : `<div class="qbar"><i style="--v: ${percent}%"></i></div>`;
  const foot =
    percent === null
      ? `<span class="status st-new">Новий</span><a class="btn btn--green btn--sm" href="${href}">Почати →</a>`
      : `<span class="status st-done">✓ Знайдено ${result!.correct} з ${result!.total}</span><a class="btn btn--outline btn--sm" href="${href}">Ще раз</a>`;

  card.innerHTML = `
    <div class="qcard-top">
      ${cardCover(meta)}
      <span class="lvl ${LEVEL_CLASS[meta.level]}">${LEVEL_LABELS[meta.level]}</span>
    </div>
    <h3><a class="qcard-link" href="${href}">${escapeHtml(meta.title)}</a></h3>
    <p>${escapeHtml(meta.description)}</p>
    <ul class="qmeta">
      <li>${meta.targetCount} ${pluralUk(meta.targetCount, ['структура', 'структури', 'структур'])}</li>
    </ul>
    ${bar}
    <div class="qcard-foot">${foot}</div>`;
  return card;
}
