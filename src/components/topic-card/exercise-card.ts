import { pageUrl } from '@/utils/url';
import {
  LEVEL_CLASS,
  LEVEL_LABELS,
  type ExerciseMeta,
  type Topic,
} from '@/services/content.types';
import { cardCover } from './card-cover';
import { escapeHtml } from '@/utils/escape-html';

/** Картка вправи для каталогу: рівень, назва, опис, обладнання і м'язи-агоністи. */
export function renderExerciseCard(
  meta: ExerciseMeta,
  topic?: Topic,
): HTMLElement {
  const card = document.createElement('article');
  card.className = 'qcard article-card';
  card.dataset.topic = meta.topicId;
  card.dataset.icon = meta.icon.kind;

  const href = pageUrl(`/exercise/?id=${encodeURIComponent(meta.id)}`);
  card.innerHTML = `
    <div class="qcard-top">
      ${cardCover(meta)}
      <span class="lvl ${LEVEL_CLASS[meta.level]}">${LEVEL_LABELS[meta.level]}</span>
    </div>
    ${topic ? `<span class="article-topic">${escapeHtml(topic.title)}</span>` : ''}
    <h3><a class="qcard-link" href="${href}">${escapeHtml(meta.title)}</a></h3>
    <p>${escapeHtml(meta.description)}</p>
    <ul class="qmeta">
      <li>${escapeHtml(meta.equipment)}</li>
      ${meta.agonists.length ? `<li>Агоністи: ${escapeHtml(meta.agonists.join(', '))}</li>` : ''}
    </ul>
    <div class="qcard-foot"><span></span><a class="btn btn--primary btn--sm" href="${href}">Розбір →</a></div>`;
  return card;
}
