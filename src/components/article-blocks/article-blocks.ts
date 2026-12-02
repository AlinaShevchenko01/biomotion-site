/**
 * Блоки тексту (статті, теми довідника): абзаци з **жирним** і посиланнями [1], заголовки, списки, таблиці, ілюстрації,
 * а також список джерел. Спільне для сторінок статті і теми довідника.
 */
import type { ArticleBlock, ArticleSource } from '@/services/content.types';
import { SOURCE_KIND_LABELS } from '@/services/content.types';
import { escapeHtml } from '@/utils/escape-html';

/** Текст абзацу: **жирний** і посилання на джерела [1] / [1, 3] → верхні індекси з переходом до списку джерел */
export const rich = (text: string) =>
  escapeHtml(text)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\[(\d+(?:,\s*\d+)*)\]/g, (_, list: string) => {
      const links = list
        .split(',')
        .map((n) => n.trim())
        .map((n) => `<a href="#src-${n}" aria-label="Джерело ${n}">${n}</a>`)
        .join(', ');
      return `<sup class="ref">[${links}]</sup>`;
    });

/** id для заголовка: порядковий номер розділу (стабільний і без проблем з кирилицею в адресі) */
export const sectionId = (i: number) => `section-${i + 1}`;

export const block = (b: ArticleBlock, h2Index: number): string => {
  switch (b.type) {
    case 'h2':
      return `<h2 id="${sectionId(h2Index)}">${escapeHtml(b.text)}</h2>`;
    case 'figure':
      return `<figure class="post-figure">
        <a href="${escapeHtml(b.image)}" data-zoom="${escapeHtml(b.caption.replace(/\*\*/g, '').replace(/\s*\[[\d,\s]+\]/g, ''))}" title="Збільшити"><img src="${escapeHtml(b.image)}" alt="${escapeHtml(b.alt)}" width="${b.width}" height="${b.height}" loading="lazy" decoding="async"></a>
        <figcaption>${rich(b.caption)}<span class="post-credit"><a href="${escapeHtml(b.source)}" target="_blank" rel="noopener">${escapeHtml(b.credit)}</a></span></figcaption>
      </figure>`;
    case 'p':
      return `<p>${rich(b.text)}</p>`;
    case 'note':
      return `<aside class="post-note">${rich(b.text)}</aside>`;
    case 'ul':
      return `<ul>${b.items.map((i) => `<li>${rich(i)}</li>`).join('')}</ul>`;
    case 'table':
      return `<div class="post-table"><table>
        ${b.caption ? `<caption>${rich(b.caption)}</caption>` : ''}
        <thead><tr>${b.head.map((h) => `<th scope="col">${escapeHtml(h)}</th>`).join('')}</tr></thead>
        <tbody>${b.rows.map((r) => `<tr>${r.map((c, i) => (i ? `<td>${rich(c)}</td>` : `<th scope="row">${rich(c)}</th>`)).join('')}</tr>`).join('')}</tbody>
      </table></div>`;
  }
};

/** Список джерел: <li id="src-N"> з типом, описом і посиланнями */
export const sourcesHtml = (sources: ArticleSource[]): string =>
  sources
    .map(
      (s) => `<li id="src-${s.n}" value="${s.n}">
          <span class="src-kind">${SOURCE_KIND_LABELS[s.kind]}</span>
          <span class="src-cite">${escapeHtml(s.citation)}</span>
          <span class="src-links">
            <a href="${escapeHtml(s.url)}" target="_blank" rel="noopener">Оригінал ↗</a>
            ${s.pubmed && s.pubmed !== s.url ? `<a href="${escapeHtml(s.pubmed)}" target="_blank" rel="noopener">PubMed ↗</a>` : ''}
          </span>
        </li>`,
    )
    .join('');
