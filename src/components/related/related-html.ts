/**
 * HTML карток «Пов'язане». Без браузерних залежностей: той самий код малює блок на сторінці
 * (related.ts) і вписує його в зібраний HTML для пошуковиків (plugins/seo.ts).
 */
import {
  KIND_ACTION,
  KIND_LABEL,
  type RelatedItem,
  type ReviewTarget,
} from '../../features/related/related-graph';
import type { Level } from '../../db/schema';

const LEVELS: Record<Level, string> = {
  b: 'Базовий',
  m: 'Середній',
  a: 'Поглиблений',
};

const esc = (t: string) =>
  t.replace(
    /[&<>"']/g,
    (c) =>
      `&${{ '&': 'amp', '<': 'lt', '>': 'gt', '"': 'quot', "'": '#39' }[c]};`,
  );

/** base — початок адреси сайту ('/' або '/biomotion-site/') */
const href = (base: string, path: string) =>
  esc(base.replace(/\/$/, '') + path);

export function relatedItemsHtml(items: RelatedItem[], base: string): string {
  return items
    .map(
      (it) => `<li class="rel-item rel-${it.kind}${it.next ? ' rel-next' : ''}">
  <a class="rel-link" href="${href(base, it.path)}">
    <span class="rel-kind">${it.next ? 'Наступний крок · ' : ''}${KIND_LABEL[it.kind]} · ${LEVELS[it.level]}</span>
    <b class="rel-title">${esc(it.title)}</b>
    <span class="rel-desc">${esc(it.description)}</span>
    <span class="rel-go">${KIND_ACTION[it.kind]} →</span>
  </a>
</li>`,
    )
    .join('');
}

const plural = (n: number) =>
  n % 10 === 1 && n % 100 !== 11
    ? 'помилка'
    : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100)
      ? 'помилки'
      : 'помилок';

/** Список «що повторити»: конкретне місце в матеріалі і скільки помилок його стосується */
export function reviewItemsHtml(items: ReviewTarget[], base: string): string {
  return items
    .map(
      (it) => `<li class="rel-review rel-${it.kind}">
  <a href="${href(base, it.path)}">
    <span class="rel-kind">${KIND_LABEL[it.kind]}</span>
    <span class="rel-review-text">${it.title === it.parentTitle ? `<b>${esc(it.title)}</b>` : `${esc(it.parentTitle)} → <b>${esc(it.title)}</b>`}</span>
    <span class="rel-review-count">${it.count} ${plural(it.count)}</span>
  </a>
</li>`,
    )
    .join('');
}
