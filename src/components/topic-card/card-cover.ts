import { bodyIcon } from '@/components/body-icon/body-icon';
import type { CatalogItem } from '@/services/content.types';
import { escapeHtml } from '@/utils/escape-html';

/** Обкладинка картки каталогу: картинка з атласу, а якщо її немає в базі — силует із зоною тіла. */
export function cardCover(item: CatalogItem): string {
  if (!item.cover) return `<div class="qicon">${bodyIcon(item.icon)}</div>`;
  const credit = item.coverCredit
    ? ` title="${escapeHtml(item.coverCredit)}"`
    : '';
  return `<div class="qicon qicon--cover"${credit}><img src="${escapeHtml(item.cover)}" alt="" loading="lazy" decoding="async"></div>`;
}
