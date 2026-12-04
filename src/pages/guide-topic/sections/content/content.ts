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
import { noteHtml } from '@/utils/note-facts';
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
                ${noteHtml(s.note, rich, escapeHtml)}
              </div>
            </li>`,
          )
          .join('')}</ol>
      </div>`,
    )
    .join('');
}

/**
 * Номери, що стоять надто близько, розсуваються, щоб не закривати один одного.
 * Зсунутий номер з'єднано тонкою лінією з точкою, де структура насправді.
 * Перераховується при зміні розміру схеми (на телефоні номери відносно більші).
 */
function spreadPins(canvas: HTMLElement): void {
  const pins = qsa<HTMLElement>('.gd-pin', canvas);
  const layout = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h || !pins.length) return;
    const size = pins[0].offsetWidth;
    const gap = size + 2; // мінімальна відстань між центрами
    const home = pins.map((p) => [
      (parseFloat(p.style.left) / 100) * w,
      (parseFloat(p.style.top) / 100) * h,
    ]);
    const pos = home.map(([x, y]) => [x, y]);
    for (let iter = 0; iter < 80; iter++) {
      let moved = false;
      for (let i = 0; i < pos.length; i++)
        for (let j = i + 1; j < pos.length; j++) {
          let dx = pos[j][0] - pos[i][0];
          let dy = pos[j][1] - pos[i][1];
          let d = Math.hypot(dx, dy);
          if (d >= gap) continue;
          if (d < 0.01) {
            // однакові точки: розводимо по вертикалі
            dx = 0;
            dy = 1;
            d = 1;
          }
          const push = (gap - d) / 2 + 0.1;
          const ux = dx / d;
          const uy = dy / d;
          pos[i][0] -= ux * push;
          pos[i][1] -= uy * push;
          pos[j][0] += ux * push;
          pos[j][1] += uy * push;
          moved = true;
        }
      // номер не виходить за межі схеми
      const r = size / 2;
      pos.forEach((p) => {
        p[0] = Math.min(w - r, Math.max(r, p[0]));
        p[1] = Math.min(h - r, Math.max(r, p[1]));
      });
      if (!moved) break;
    }
    pins.forEach((p, i) => {
      const dx = pos[i][0] - home[i][0];
      const dy = pos[i][1] - home[i][1];
      const dist = Math.hypot(dx, dy);
      // лінію малюємо, лише коли номер помітно відійшов від своєї точки
      const shifted = dist > size / 3;
      p.classList.toggle('is-shifted', shifted);
      p.style.setProperty('--dx', `${dx.toFixed(1)}px`);
      p.style.setProperty('--dy', `${dy.toFixed(1)}px`);
      // лінія від краю кружка до справжньої точки
      p.style.setProperty(
        '--lead',
        shifted ? `${Math.max(0, dist - size / 2).toFixed(1)}px` : '0px',
      );
      p.style.setProperty('--r', `${size / 2}px`);
      p.style.setProperty('--ang', `${Math.atan2(-dy, -dx).toFixed(3)}rad`);
    });
  };
  new ResizeObserver(layout).observe(canvas);
  qs('img', canvas)?.addEventListener('load', layout);
  layout();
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
  const section = qs('#structures', root)!;
  if (g.structuresTitle)
    qs('[data-gd-title]', section)!.textContent = g.structuresTitle;
  // тема без схем (терміни, назви рухів): лишається тільки перелік
  if (!g.views.length) {
    qs('[data-gd-views]', section)?.remove();
    qs('[data-gd-hint]', section)?.remove();
  }

  set(
    'meta',
    [
      g.views.length
        ? `${g.structureCount} ${pluralUk(g.structureCount, ['структура', 'структури', 'структур'])} на схемах`
        : `${g.structureCount} ${pluralUk(g.structureCount, ['термін', 'терміни', 'термінів'])}`,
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

  const views = qs('[data-gd-views]', section);
  if (views)
    views.innerHTML = g.views.map((v) => viewHtml(v, g.structures)).join('');
  qs('[data-gd-legend]', section)!.innerHTML = legendHtml(g.structures);
  initLinks(section);
  qsa<HTMLElement>('.gd-canvas', section).forEach(spreadPins);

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
