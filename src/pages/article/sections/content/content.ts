import { pageUrl } from '@/utils/url';
import type {
  Article,
  ArticleBlock,
  QuizMeta,
  Topic,
} from '@/services/content.types';
import { LEVEL_LABELS } from '@/services/content.types';
import {
  block,
  sectionId,
  sourcesHtml,
} from '@/components/article-blocks/article-blocks';
import { escapeHtml } from '@/utils/escape-html';
import { formatDateUk } from '@/utils/format-date-uk';
import { pluralUk } from '@/utils/plural-uk';
import { qs } from '@/utils/qs';
import { setItemTitle } from '@/utils/query-param';

export function renderArticle(a: Article, topic?: Topic): void {
  const root = qs('[data-post]')!;
  const set = (attr: string, html: string) =>
    (qs(`[data-post-${attr}]`, root)!.innerHTML = html);

  setItemTitle(`${a.title} — BioMotion`);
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
  set('sources', sourcesHtml(a.sources));
  root.removeAttribute('aria-busy');
}

/** Блок «Перевір себе» з посиланням на тест до статті */
export function renderArticleQuiz(quiz: QuizMeta): void {
  const box = qs('[data-post-check]')!;
  qs('[data-post-check-meta]', box)!.textContent =
    `${quiz.questionCount} ${pluralUk(quiz.questionCount, ['питання', 'питання', 'питань'])} · ~${quiz.minutes} хв. Пояснення після кожної відповіді. Тест також є в розділі «Тести».`;
  qs<HTMLAnchorElement>('[data-post-check-link]', box)!.href = pageUrl(
    `/quiz/${encodeURIComponent(quiz.id)}/`,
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
