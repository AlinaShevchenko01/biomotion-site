import { pageUrl } from '@/utils/url';
import {
  LEVEL_CLASS,
  LEVEL_LABELS,
  type Model3dMeta,
} from '@/services/content.types';
import type { Model3dResult } from '@/services/progress.service';
import { escapeHtml } from '@/utils/escape-html';
import { pluralUk } from '@/utils/plural-uk';
import { cardCover } from './card-cover';

/** Адреса сторінки 3D-моделі */
export const model3dUrl = (id: string) =>
  pageUrl(`/model-3d/?id=${encodeURIComponent(id)}`);

/** Картка 3D-моделі: скільки структур і завдань, останній результат «Знайди м'яз». */
export function renderModel3dCard(
  meta: Model3dMeta,
  result?: Model3dResult | null,
): HTMLElement {
  const card = document.createElement('article');
  card.className = 'qcard';
  card.dataset.topic = meta.topicId;
  card.dataset.level = meta.level;

  const href = model3dUrl(meta.id);
  const percent = result
    ? Math.round((result.firstTry / result.total) * 100)
    : null;
  const bar =
    percent === null
      ? '<div class="qbar empty"></div>'
      : `<div class="qbar"><i style="--v: ${percent}%"></i></div>`;
  const foot =
    percent === null
      ? `<span class="status st-new">Нова</span><a class="btn btn--green btn--sm" href="${href}">Відкрити →</a>`
      : `<span class="status st-done">✓ З першої спроби ${result!.firstTry} з ${result!.total}</span><a class="btn btn--outline btn--sm" href="${href}">Відкрити</a>`;

  card.innerHTML = `
    <div class="qcard-top">
      ${cardCover(meta)}
      <span class="lvl ${LEVEL_CLASS[meta.level]}">${LEVEL_LABELS[meta.level]}</span>
    </div>
    <h3><a class="qcard-link" href="${href}">${escapeHtml(meta.title)}</a></h3>
    <p>${escapeHtml(meta.description)}</p>
    <ul class="qmeta">
      <li>${meta.structureCount} ${pluralUk(meta.structureCount, ['структура', 'структури', 'структур'])}</li>
      <li>${meta.taskCount} ${pluralUk(meta.taskCount, ['завдання', 'завдання', 'завдань'])}</li>
    </ul>
    ${bar}
    <div class="qcard-foot">${foot}</div>`;
  return card;
}
