import { pageUrl } from '@/utils/url';
import {
  LEVEL_CLASS,
  LEVEL_LABELS,
  type GuideTopicMeta,
  type Topic,
} from '@/services/content.types';
import { cardCover } from './card-cover';
import { escapeHtml } from '@/utils/escape-html';
import { pluralUk } from '@/utils/plural-uk';

/** Картка теми довідника: тема, рівень, назва, опис, кількість структур і схем. */
export function renderGuideCard(
  meta: GuideTopicMeta,
  topic?: Topic,
): HTMLElement {
  const card = document.createElement('article');
  card.className = 'qcard article-card';
  card.dataset.topic = meta.topicId;
  card.dataset.icon = meta.icon.kind;

  const href = pageUrl(`/guide-topic/${encodeURIComponent(meta.id)}/`);
  card.innerHTML = `
    <div class="qcard-top">
      ${cardCover(meta)}
      <span class="lvl ${LEVEL_CLASS[meta.level]}">${LEVEL_LABELS[meta.level]}</span>
    </div>
    ${topic ? `<span class="article-topic">${escapeHtml(topic.title)}</span>` : ''}
    <h3><a class="qcard-link" href="${href}">${escapeHtml(meta.title)}</a></h3>
    <p>${escapeHtml(meta.description)}</p>
    <ul class="qmeta">
      ${meta.position ? `<li>Крок ${meta.position}</li>` : ''}
      <li>${meta.structureCount} ${pluralUk(meta.structureCount, meta.viewCount ? ['структура', 'структури', 'структур'] : ['термін', 'терміни', 'термінів'])}</li>
      ${meta.viewCount ? `<li>${meta.viewCount} ${pluralUk(meta.viewCount, ['схема', 'схеми', 'схем'])}</li>` : ''}
    </ul>
    <div class="qcard-foot"><span></span><a class="btn btn--primary btn--sm" href="${href}">Відкрити →</a></div>`;
  return card;
}
