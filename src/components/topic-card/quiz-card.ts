import { pageUrl } from '@/utils/url';
import {
  LEVEL_CLASS,
  LEVEL_LABELS,
  type QuizMeta,
} from '@/services/content.types';
import type { QuizResult } from '@/services/progress.service';
import { cardCover } from './card-cover';
import { escapeHtml } from '@/utils/escape-html';
import { pluralUk } from '@/utils/plural-uk';

/** Картка тесту для переліку. Якщо є збережений результат — показує відсоток і «Ще раз». */
export function renderQuizCard(
  meta: QuizMeta,
  result?: QuizResult | null,
): HTMLElement {
  const card = document.createElement('article');
  card.className = 'qcard';
  card.dataset.topic = meta.topicId;
  card.dataset.level = meta.level;
  card.dataset.quizId = meta.id;

  const href = pageUrl(`/quiz/?id=${encodeURIComponent(meta.id)}`);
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
      : `<span class="status st-done">✓ Пройдено · ${percent}%</span><a class="btn btn--outline btn--sm" href="${href}">Ще раз</a>`;

  card.innerHTML = `
    <div class="qcard-top">
      ${cardCover(meta)}
      <span class="lvl ${LEVEL_CLASS[meta.level]}">${LEVEL_LABELS[meta.level]}</span>
    </div>
    <h3><a class="qcard-link" href="${href}">${escapeHtml(meta.title)}</a></h3>
    <p>${escapeHtml(meta.description)}</p>
    <ul class="qmeta">
      <li>${meta.questionCount} ${pluralUk(meta.questionCount, ['питання', 'питання', 'питань'])}</li>
      <li>~${meta.minutes} хв</li>
    </ul>
    ${bar}
    <div class="qcard-foot">${foot}</div>`;
  return card;
}
