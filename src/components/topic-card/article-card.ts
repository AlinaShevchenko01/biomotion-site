import { pageUrl } from '@/utils/url';
import {
  LEVEL_CLASS,
  LEVEL_LABELS,
  type ArticleMeta,
  type Topic,
} from '@/services/content.types';
import { cardCover } from './card-cover';
import { escapeHtml } from '@/utils/escape-html';
import { formatDateUk } from '@/utils/format-date-uk';

/** Картка статті для переліку: тема, рівень, назва, опис, час читання і дата. */
export function renderArticleCard(
  meta: ArticleMeta,
  topic?: Topic,
): HTMLElement {
  const card = document.createElement('article');
  card.className = 'qcard article-card';
  card.dataset.topic = meta.topicId;
  card.dataset.icon = meta.icon.kind;

  const href = pageUrl(`/article/?id=${encodeURIComponent(meta.id)}`);
  card.innerHTML = `
    <div class="qcard-top">
      ${cardCover(meta)}
      <span class="lvl ${LEVEL_CLASS[meta.level]}">${LEVEL_LABELS[meta.level]}</span>
    </div>
    ${topic ? `<span class="article-topic">${escapeHtml(topic.title)}</span>` : ''}
    <h3><a class="qcard-link" href="${href}">${escapeHtml(meta.title)}</a></h3>
    <p>${escapeHtml(meta.description)}</p>
    <ul class="qmeta">
      <li>${meta.readingMinutes} хв читання</li>
      <li>${formatDateUk(meta.addedAt)}</li>
    </ul>
    <div class="qcard-foot"><span></span><a class="btn btn--primary btn--sm" href="${href}">Читати →</a></div>`;
  return card;
}
