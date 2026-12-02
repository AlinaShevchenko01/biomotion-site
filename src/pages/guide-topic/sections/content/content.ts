import {
  block,
  rich,
  sectionId,
  sourcesHtml,
} from '@/components/article-blocks/article-blocks';
import type {
  ArticleBlock,
  GuideStructure,
  GuideTopic,
  GuideView,
  QuizMeta,
  Topic,
} from '@/services/content.types';
import { LEVEL_LABELS } from '@/services/content.types';
import { escapeHtml } from '@/utils/escape-html';
import { formatDateUk } from '@/utils/format-date-uk';
import { pageUrl } from '@/utils/url';
import { pluralUk } from '@/utils/plural-uk';
import { qs, qsa } from '@/utils/qs';
import { setItemTitle } from '@/utils/query-param';

type H2 = Extract<ArticleBlock, { type: 'h2' }>;
const isH2 = (b: ArticleBlock): b is H2 => b.type === 'h2';

/** Блоки тексту; заголовки нумеруються з `from`, щоб id не повторювалися між частинами сторінки */
function blocksHtml(blocks: ArticleBlock[], from: number): string {
  let h2 = from - 1;
  return blocks.map((b) => block(b, isH2(b) ? ++h2 : h2)).join('');
}

/** Схема: картинка і номери поверх неї (координати у відсотках) */
function viewHtml(v: GuideView, structures: GuideStructure[]): string {
  const pins = structures
    .filter((s) => s.marks[v.id])
    .map((s) => {
      const [x, y] = s.marks[v.id];
      return `<button type="button" class="gd-pin${x >= 50 ? ' gd-pin--tip-left' : ''}" data-n="${s.n}" style="left:${x}%;top:${y}%"
        aria-label="${s.n}. ${escapeHtml(s.nameUk)}"><span>${s.n}</span><em class="gd-pin-tip" aria-hidden="true">${escapeHtml(s.nameUk)}</em></button>`;
    })
    .join('');
  return `<figure class="gd-view">
    <figcaption class="gd-view-title">${escapeHtml(v.title)}</figcaption>
    <div class="gd-canvas">
      <img src="${escapeHtml(v.image)}" alt="${escapeHtml(v.alt)}" width="${v.width}" height="${v.height}" decoding="async">
      ${pins}
    </div>
    <span class="post-credit"><a href="${escapeHtml(v.source)}" target="_blank" rel="noopener">${escapeHtml(v.credit)}</a></span>
  </figure>`;
}

/** Перелік структур за групами: номер, назва українською, латиною, англійською і коротка примітка */
function legendHtml(structures: GuideStructure[]): string {
  const groups = [...new Set(structures.map((s) => s.group))];
  return groups
    .map(
      (g) => `<div class="gd-group">
        <h3>${escapeHtml(g)}</h3>
        <ol>${structures
          .filter((s) => s.group === g)
          .map(
            (
              s,
            ) => `<li class="gd-item" data-n="${s.n}" id="${escapeHtml(s.id)}" tabindex="0">
              <span class="gd-num">${s.n}</span>
              <div class="gd-text">
                <span class="gd-name"><b>${escapeHtml(s.nameUk)}</b> <i lang="la">${escapeHtml(s.nameLa)}</i></span>
                <span class="gd-en" lang="en">${escapeHtml(s.nameEn)}</span>
                <span class="gd-note">${rich(s.note)}</span>
              </div>
            </li>`,
          )
          .join('')}</ol>
      </div>`,
    )
    .join('');
}

/** Підсвічування: назва ↔ номери на схемах; «Сховати назви» для самоперевірки */
function initLinks(root: HTMLElement): void {
  const items = qsa<HTMLElement>('.gd-item', root);
  const pins = qsa<HTMLElement>('.gd-pin', root);
  let locked: string | null = null;

  const show = (n: string | null) => {
    pins.forEach((p) => p.classList.toggle('is-active', p.dataset.n === n));
    items.forEach((i) => i.classList.toggle('is-active', i.dataset.n === n));
    root.classList.toggle('has-active', n !== null);
  };
  const toggle = (n: string) => {
    locked = locked === n ? null : n;
    show(locked);
    items.find((i) => i.dataset.n === n)?.classList.add('is-revealed');
  };

  items.forEach((item) => {
    const n = item.dataset.n!;
    item.addEventListener('mouseenter', () => show(n));
    item.addEventListener('mouseleave', () => show(locked));
    item.addEventListener('focus', () => show(n));
    item.addEventListener('blur', () => show(locked));
    item.addEventListener('click', (e) => {
      // клік по посиланню на джерело не перемикає підсвічування
      if ((e.target as Element).closest('a')) return;
      toggle(n);
      // на телефоні (без наведення) прокручуємо до схеми, щоб було видно номер
      if (locked && !window.matchMedia('(hover: hover)').matches)
        qs('[data-gd-views]', root)?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
    });
    item.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        toggle(n);
      }
    });
  });
  pins.forEach((pin) => {
    const n = pin.dataset.n!;
    pin.addEventListener('mouseenter', () => show(n));
    pin.addEventListener('mouseleave', () => show(locked));
    pin.addEventListener('focus', () => show(n));
    pin.addEventListener('blur', () => show(locked));
    pin.addEventListener('click', () => toggle(n));
  });

  // номери лишаються, назви з'являються лише після натискання на номер чи рядок
  const hide = qs<HTMLInputElement>('[data-gd-hide]', root)!;
  hide.addEventListener('change', () => {
    root.classList.toggle('is-hidden-names', hide.checked);
    items.forEach((i) => i.classList.remove('is-revealed'));
    locked = null;
    show(null);
  });
}

export function renderGuideTopic(g: GuideTopic, topic?: Topic): void {
  const root = qs('[data-post]')!;
  const set = (attr: string, html: string) =>
    (qs(`[data-post-${attr}]`, root)!.innerHTML = html);

  setItemTitle(`${g.title} — Довідник BioMotion`);
  qs('meta[name="description"]')?.setAttribute('content', g.description);

  set('crumb', escapeHtml(g.title));
  set('topic', escapeHtml(topic?.title ?? ''));
  set('title', escapeHtml(g.title));
  set('lead', escapeHtml(g.lead));
  set(
    'meta',
    [
      `${g.structureCount} ${pluralUk(g.structureCount, ['структура', 'структури', 'структур'])} на схемах`,
      `Рівень: ${LEVEL_LABELS[g.level].toLowerCase()}`,
      g.reviewedAt ? `Факти перевірено ${formatDateUk(g.reviewedAt)}` : '',
    ]
      .filter(Boolean)
      .map((m) => `<li>${escapeHtml(m)}</li>`)
      .join(''),
  );

  const introH2 = g.intro.filter(isH2);
  const bodyH2 = g.body.filter(isH2);
  set('body', blocksHtml(g.intro, 0));
  set('after', blocksHtml(g.body, introH2.length));

  const section = qs('#structures', root)!;
  qs('[data-gd-views]', section)!.innerHTML = g.views
    .map((v) => viewHtml(v, g.structures))
    .join('');
  qs('[data-gd-legend]', section)!.innerHTML = legendHtml(g.structures);
  initLinks(section);

  const toc: [string, string][] = [
    ...introH2.map((b, i): [string, string] => [sectionId(i), b.text]),
    ['structures', qs('#structures-title', section)!.textContent ?? ''],
    ...bodyH2.map((b, i): [string, string] => [
      sectionId(introH2.length + i),
      b.text,
    ]),
    ['sources-title', 'Джерела'],
  ];
  set(
    'toc',
    toc
      .map(([id, text]) => `<li><a href="#${id}">${escapeHtml(text)}</a></li>`)
      .join(''),
  );
  highlightToc(root);
  set('sources', sourcesHtml(g.sources));
  root.removeAttribute('aria-busy');
}

/** «Перевір себе»: посилання на тест до теми */
export function renderGuideQuiz(quiz: QuizMeta): void {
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
    qsa<HTMLAnchorElement>('[data-post-toc] a', root).map((a) => [
      a.hash.slice(1),
      a,
    ]),
  );
  const observer = new IntersectionObserver(
    (entries) =>
      entries
        .filter((e) => e.isIntersecting)
        .forEach((e) => {
          links.forEach((a) => a.removeAttribute('aria-current'));
          links.get(e.target.id)?.setAttribute('aria-current', 'true');
        }),
    { rootMargin: '-20% 0px -70% 0px' },
  );
  links.forEach((_, id) => {
    const el = document.getElementById(id);
    if (el) observer.observe(el);
  });
}

export function showGuideError(): void {
  qs('[data-post]')!.hidden = true;
  qs('[data-post-error]')!.hidden = false;
}
