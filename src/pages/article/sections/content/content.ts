import { pageUrl } from '@/utils/url';
import type {
  Article,
  ArticleBlock,
  QuizMeta,
  Topic,
} from '@/services/content.types';
import { LEVEL_LABELS, SOURCE_KIND_LABELS } from '@/services/content.types';
import { escapeHtml } from '@/utils/escape-html';
import { formatDateUk } from '@/utils/format-date-uk';
import { pluralUk } from '@/utils/plural-uk';
import { qs } from '@/utils/qs';

/** Текст абзацу: **жирний** і посилання на джерела [1] / [1, 3] → верхні індекси з переходом до списку джерел */
const rich = (text: string) =>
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
const sectionId = (i: number) => `section-${i + 1}`;

const block = (b: ArticleBlock, h2Index: number): string => {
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

export function renderArticle(a: Article, topic?: Topic): void {
  const root = qs('[data-post]')!;
  const set = (attr: string, html: string) =>
    (qs(`[data-post-${attr}]`, root)!.innerHTML = html);

  document.title = `${a.title} — BioMotion`;
  qs('meta[name="description"]')?.setAttribute('content', a.description);

  set('crumb', escapeHtml(a.title));
  set('topic', escapeHtml(topic?.title ?? ''));
  set('title', escapeHtml(a.title));
  set('lead', escapeHtml(a.lead));
  set(
    'meta',
    [
      `${a.readingMinutes} хв читання`,
      `Рівень: ${LEVEL_LABELS[a.level].toLowerCase()}`,
      formatDateUk(a.addedAt),
      a.reviewedAt ? `Факти перевірено ${formatDateUk(a.reviewedAt)}` : '',
    ]
      .filter(Boolean)
      .map((m) => `<li>${escapeHtml(m)}</li>`)
      .join(''),
  );
  let h2 = -1;
  set(
    'body',
    a.body.map((b) => block(b, b.type === 'h2' ? ++h2 : h2)).join(''),
  );
  set(
    'toc',
    a.body
      .filter(
        (b): b is Extract<ArticleBlock, { type: 'h2' }> => b.type === 'h2',
      )
      .map(
        (b, i) =>
          `<li><a href="#${sectionId(i)}">${escapeHtml(b.text)}</a></li>`,
      )
      .join('') + '<li><a href="#sources-title">Джерела</a></li>',
  );
  highlightToc(root);
  set(
    'sources',
    a.sources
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
      .join(''),
  );
  root.removeAttribute('aria-busy');
}

/** Блок «Перевір себе» з посиланням на тест до статті */
export function renderArticleQuiz(quiz: QuizMeta): void {
  const box = qs('[data-post-check]')!;
  qs('[data-post-check-meta]', box)!.textContent =
    `${quiz.questionCount} ${pluralUk(quiz.questionCount, ['питання', 'питання', 'питань'])} · ~${quiz.minutes} хв. Пояснення після кожної відповіді. Тест також є в розділі «Тести».`;
  qs<HTMLAnchorElement>('[data-post-check-link]', box)!.href = pageUrl(
    `/quiz/?id=${encodeURIComponent(quiz.id)}`,
  );
  box.hidden = false;
}

/** Підсвічує в змісті розділ, який зараз читають */
function highlightToc(root: HTMLElement): void {
  const links = new Map(
    [...root.querySelectorAll<HTMLAnchorElement>('[data-post-toc] a')].map(
      (a) => [a.hash.slice(1), a],
    ),
  );
  const observer = new IntersectionObserver(
    (entries) => {
      entries
        .filter((e) => e.isIntersecting)
        .forEach((e) => {
          links.forEach((a) => a.removeAttribute('aria-current'));
          links.get(e.target.id)?.setAttribute('aria-current', 'true');
        });
    },
    { rootMargin: '-20% 0px -70% 0px' },
  );
  links.forEach((_, id) => {
    const el = document.getElementById(id);
    if (el) observer.observe(el);
  });
}

export function showArticleError(): void {
  qs('[data-post]')!.hidden = true;
  qs('[data-post-error]')!.hidden = false;
}
