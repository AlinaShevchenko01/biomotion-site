/**
 * SEO для зібраного сайту (працює лише під час `vite build`, у dev нічого не робить).
 *
 * 1. Кожна сторінка отримує canonical, Open Graph і Twitter-теги, головна — розмітку WebSite.
 * 2. Для кожного тесту, статті, теми довідника, колоди, вправи атласу і 3D-моделі
 *    створюється окрема сторінка з власною адресою: /quiz/skeleton-overview/, /article/atp-resynthesis/ …
 *    У ній уже є свій <title>, опис, структуровані дані (schema.org) і основний текст,
 *    тож пошуковик бачить зміст ще до запуску JavaScript. Далі сторінку, як і раніше, малює її .ts-файл.
 *    Унизу кожної такої сторінки — блок «Пов'язане» з готовими посиланнями на довідник, статті, тести,
 *    картки, атлас і 3D з тієї самої теми (features/related/related-graph.ts): внутрішня перелінковка
 *    працює і без JavaScript.
 * 3. sitemap.xml і robots.txt.
 *
 * Дані беруться з того самого джерела, що й на сайті: src/db/tables або Supabase (plugins/content.ts).
 */
import fs from 'node:fs';
import path from 'node:path';
import type { Plugin } from 'vite';
import type { ArticleBlock, Level } from '../src/db/schema';
import { getContent, type Content } from './content';
import { plainTermText } from '../src/features/term-lang/term-markup';
import {
  buildGraph,
  relatedTo,
  type RelKind,
} from '../src/features/related/related-graph';
import { relatedItemsHtml } from '../src/components/related/related-html';
import { noteHtml } from '../src/utils/note-facts';

/** Таблиці контенту: з файлів або з Supabase (див. plugins/content.ts), заповнюються на початку closeBundle */
let articles: Content['articles'] = [];
let articleSources: Content['article_sources'] = [];
let atlases: Content['atlases'] = [];
let decks: Content['decks'] = [];
let guideSources: Content['guide_sources'] = [];
let guideStructures: Content['guide_structures'] = [];
let guideTopics: Content['guide_topics'] = [];
let models3d: Content['models3d'] = [];
let questions: Content['questions'] = [];
let quizzes: Content['quizzes'] = [];
let topics: Content['topics'] = [];
let anatomyTerms: Content['anatomy_terms'] = [];
let atlasTargets: Content['atlas_targets'] = [];
let cards: Content['cards'] = [];
let structures3d: Content['structures3d'] = [];

export interface SeoOptions {
  /** Повна адреса сайту з кінцевим слешем, напр. https://alinashevchenko01.github.io/biomotion-site/ */
  siteUrl: string;
  siteName?: string;
  /** Код підтвердження Google Search Console (тег meta google-site-verification), лише на головній */
  googleVerification?: string;
  /** Токен Cloudflare Web Analytics: статистика відвідувань без cookies, вставляється на всі сторінки */
  cfAnalyticsToken?: string;
}

/** Розділи сайту (сторінки-списки) для хлібних крихт */
const SECTIONS: Record<string, { route: string; name: string }> = {
  quiz: { route: 'quizzes/', name: 'Тести' },
  article: { route: 'articles/', name: 'Статті' },
  'guide-topic': { route: 'guide/', name: 'Довідник' },
  deck: { route: 'flashcards/', name: 'Флеш-картки' },
  'atlas-task': { route: 'atlas/', name: 'Інтерактивний атлас' },
  'model-3d': { route: 'atlas-3d/', name: '3D-моделі' },
};

/** Яка сторінка — який вид матеріалу в карті зв'язків */
const PAGE_KIND: Record<string, RelKind> = {
  quiz: 'quiz',
  article: 'article',
  'guide-topic': 'guide',
  deck: 'deck',
  'atlas-task': 'atlas',
  'model-3d': 'model3d',
};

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

/** Текст без розмітки: **жирний** → жирний, посилання на джерела [1] прибираються */
const plain = (t: string) =>
  t
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/\s*\[\d+(?:,\s*\d+)*\]/g, '')
    .trim();

const rich = (t: string) =>
  esc(t)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(
      /\[(\d+(?:,\s*\d+)*)\]/g,
      (_m, list: string) =>
        `<sup class="ref">[${list
          .split(',')
          .map((n) => `<a href="#src-${n.trim()}">${n.trim()}</a>`)
          .join(', ')}]</sup>`,
    );

/** Попередній текст статті/теми (без ілюстрацій — їх додає скрипт сторінки) */
function blocksHtml(blocks: ArticleBlock[], from = 0): string {
  let h2 = from;
  return blocks
    .map((b) => {
      switch (b.type) {
        case 'h2':
          return `<h2 id="section-${++h2}">${esc(b.text)}</h2>`;
        case 'p':
          return `<p>${rich(b.text)}</p>`;
        case 'note':
          return `<aside class="post-note">${rich(b.text)}</aside>`;
        case 'ul':
          return `<ul>${b.items.map((i) => `<li>${rich(i)}</li>`).join('')}</ul>`;
        case 'table':
          return `<div class="post-table"><table>${b.caption ? `<caption>${rich(b.caption)}</caption>` : ''}<thead><tr>${b.head.map((h) => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${b.rows.map((r) => `<tr>${r.map((c, i) => (i ? `<td>${rich(c)}</td>` : `<th scope="row">${rich(c)}</th>`)).join('')}</tr>`).join('')}</tbody></table></div>`;
        default:
          return '';
      }
    })
    .join('');
}

const sourcesHtml = (
  list: { position: number; citation: string; url: string }[],
) =>
  [...list]
    .sort((a, b) => a.position - b.position)
    .map(
      (s) =>
        `<li id="src-${s.position}" value="${s.position}"><span class="src-cite">${esc(s.citation)}</span> <a href="${esc(s.url)}" target="_blank" rel="noopener">Оригінал ↗</a></li>`,
    )
    .join('');

/** Безпечний JSON-LD усередині <script> */
const jsonLd = (data: unknown) =>
  `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;

interface Page {
  title: string;
  description: string;
  /** Адреса від кореня сайту без base: "quiz/skeleton-overview/" */
  route: string;
  image?: string;
  type?: 'website' | 'article';
  ld?: unknown[];
  /** [атрибут-мітка, html] — що вставити всередину порожніх елементів шаблону */
  fill?: [string, string][];
  lastmod?: string;
}

/** Порожня місткість з атрибутом-міткою: <h1 data-post-title></h1> → <h1 data-post-title>текст</h1> */
function fillSlot(html: string, attr: string, inner: string): string {
  const re = new RegExp(
    `(<([a-z0-9]+)\\b[^>]*\\s${attr}(?:="[^"]*")?[^>]*>)[\\s\\S]*?(</\\2>)`,
    'g',
  );
  return html.replace(re, (_m, open: string, _tag, close: string) => {
    return open + inner + close;
  });
}

/** Папка сторінки 404 у src/pages; після збірки стає dist/404.html */
const NOT_FOUND = 'not-found';

export function seo(opts: SeoOptions): Plugin {
  const siteUrl = opts.siteUrl.replace(/\/?$/, '/');
  const siteName = opts.siteName ?? 'BioMotion';
  let outDir = '';
  let base = '/';
  let command: 'build' | 'serve' = 'serve';

  const abs = (route: string) => siteUrl + route;

  /** Картинка з dist/assets за початковою назвою файлу (Vite додає хеш: skeleton-anterior-AbC123.webp) */
  let assetFiles: string[] = [];
  const assetUrl = (file?: string) => {
    if (!file) return undefined;
    const name = file.replace(/\.[a-z0-9]+$/i, '');
    const hit = assetFiles.find((f) =>
      new RegExp(
        `^${name.replace(/[-.]/g, '\\$&')}-[\\w-]{8}\\.(webp|png|jpe?g)$`,
      ).test(f),
    );
    return hit ? abs(`assets/${hit}`) : undefined;
  };
  /** Те саме, але шлях від кореня сайту — для <img> на сторінці */
  const assetPath = (file?: string) => assetUrl(file)?.replace(siteUrl, base);

  function headTags(p: Page, noindex = false): string {
    const url = abs(p.route);
    const tags = [
      `<link rel="canonical" href="${esc(url)}" />`,
      noindex ? `<meta name="robots" content="noindex, follow" />` : '',
      `<meta property="og:site_name" content="${esc(siteName)}" />`,
      `<meta property="og:locale" content="uk_UA" />`,
      `<meta property="og:type" content="${p.type ?? 'website'}" />`,
      `<meta property="og:title" content="${esc(p.title)}" />`,
      `<meta property="og:description" content="${esc(p.description)}" />`,
      `<meta property="og:url" content="${esc(url)}" />`,
      p.image ? `<meta property="og:image" content="${esc(p.image)}" />` : '',
      `<meta name="twitter:card" content="${p.image ? 'summary_large_image' : 'summary'}" />`,
      ...(p.ld ?? []).map(jsonLd),
      p.route === '' && opts.googleVerification
        ? `<meta name="google-site-verification" content="${esc(opts.googleVerification)}" />`
        : '',
      opts.cfAnalyticsToken
        ? `<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='${JSON.stringify({ token: opts.cfAnalyticsToken })}'></script>`
        : '',
    ];
    return tags.filter(Boolean).join('\n    ');
  }

  function applyPage(template: string, p: Page, noindex = false): string {
    let html = template
      .replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(p.title)}</title>`)
      .replace(
        /(<meta\s+name="description"\s+content=")[^"]*(")/,
        `$1${esc(p.description)}$2`,
      )
      .replace('</head>', `  ${headTags(p, noindex)}\n  </head>`);
    for (const [attr, inner] of p.fill ?? [])
      html = fillSlot(html, attr, inner);
    return html;
  }

  const crumbs = (page: string, name: string, route: string) => ({
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Головна', item: abs('') },
      {
        '@type': 'ListItem',
        position: 2,
        name: SECTIONS[page].name,
        item: abs(SECTIONS[page].route),
      },
      { '@type': 'ListItem', position: 3, name, item: abs(route) },
    ],
  });

  const publisher = { '@type': 'Organization', name: siteName, url: abs('') };
  const topicName = (id: string) => topics.find((t) => t.id === id)?.title;

  /** Окремі сторінки для кожного запису бази */
  function detailPages(): Record<string, Page[]> {
    return {
      quiz: quizzes.map((q) => {
        const route = `quiz/${q.id}/`;
        const qs = questions
          .filter((x) => x.quiz_id === q.id)
          .sort((a, b) => a.position - b.position);
        return {
          route,
          title: `${q.title} — тест з анатомії | ${siteName}`,
          description: q.description,
          image: assetUrl(q.cover),
          lastmod: q.created_at,
          fill: [['data-quiz-title', esc(q.title)]],
          ld: [
            {
              '@context': 'https://schema.org',
              '@type': 'Quiz',
              name: q.title,
              description: q.description,
              url: abs(route),
              inLanguage: 'uk',
              isAccessibleForFree: true,
              educationalLevel: LEVELS[q.level],
              about: { '@type': 'Thing', name: topicName(q.topic_id) },
              keywords: q.tags.join(', '),
              publisher,
              hasPart: qs.map((x) => ({
                '@type': 'Question',
                eduQuestionType: 'Multiple choice',
                text: plainTermText(x.text),
                suggestedAnswer: x.options
                  .filter((_, i) => i !== x.correct_index)
                  .map((o) => ({ '@type': 'Answer', text: o })),
                acceptedAnswer: {
                  '@type': 'Answer',
                  text: x.options[x.correct_index],
                  answerExplanation: {
                    '@type': 'Comment',
                    text: plain(x.explanation),
                  },
                },
              })),
            },
            crumbs('quiz', q.title, route),
          ],
        };
      }),

      article: articles.map((a) => {
        const route = `article/${a.id}/`;
        const src = articleSources.filter((s) => s.article_id === a.id);
        return {
          route,
          type: 'article',
          title: `${a.title} | ${siteName}`,
          description: a.description,
          image: assetUrl(a.cover),
          lastmod: a.reviewed_at ?? a.created_at,
          fill: [
            ['data-post-crumb', esc(a.title)],
            ['data-post-topic', esc(topicName(a.topic_id) ?? '')],
            ['data-post-title', esc(a.title)],
            ['data-post-lead', esc(a.lead)],
            ['data-post-body', blocksHtml(a.body)],
            ['data-post-sources', sourcesHtml(src)],
          ],
          ld: [
            {
              '@context': 'https://schema.org',
              '@type': 'Article',
              headline: a.title,
              description: a.description,
              url: abs(route),
              mainEntityOfPage: abs(route),
              inLanguage: 'uk',
              datePublished: a.created_at,
              dateModified: a.reviewed_at ?? a.created_at,
              image: assetUrl(a.cover),
              author: publisher,
              publisher,
              keywords: a.tags.join(', '),
              citation: src.map((s) => ({
                '@type': 'CreativeWork',
                name: s.citation,
                url: s.url,
              })),
            },
            crumbs('article', a.title, route),
          ],
        };
      }),

      'guide-topic': guideTopics.map((g) => {
        const route = `guide-topic/${g.id}/`;
        const structures = guideStructures
          .filter((s) => s.guide_id === g.id)
          .sort((a, b) => a.position - b.position);
        const src = guideSources.filter((s) => s.guide_id === g.id);
        const introH2 = g.intro.filter((b) => b.type === 'h2').length;
        const groups = [...new Set(structures.map((s) => s.group))];
        const legend = groups
          .map(
            (grp) =>
              `<div class="gd-group"><h3>${esc(grp)}</h3><ol>${structures
                .filter((s) => s.group === grp)
                .map(
                  (s) =>
                    `<li class="gd-item" id="${esc(s.id)}"><span class="gd-num">${s.position}</span><div class="gd-text"><span class="gd-name"><b>${esc(s.name_uk)}</b> <i lang="la">${esc(s.name_la)}</i></span> <span class="gd-en" lang="en">${esc(s.name_en)}</span> ${noteHtml(s.note, rich, esc)}</div></li>`,
                )
                .join('')}</ol></div>`,
          )
          .join('');
        return {
          route,
          type: 'article',
          title: `${g.title}: назви українською і латиною — довідник | ${siteName}`,
          description: g.description,
          image: assetUrl(g.cover),
          lastmod: g.reviewed_at ?? g.created_at,
          fill: [
            ['data-post-crumb', esc(g.title)],
            ['data-post-topic', esc(topicName(g.topic_id) ?? '')],
            ['data-post-title', esc(g.title)],
            ['data-post-lead', esc(g.lead)],
            ['data-post-body', blocksHtml(g.intro)],
            ['data-gd-title', esc(g.structures_title ?? 'Основні кістки')],
            ['data-gd-legend', legend],
            ['data-post-after', blocksHtml(g.body, introH2)],
            ['data-post-sources', sourcesHtml(src)],
          ],
          ld: [
            {
              '@context': 'https://schema.org',
              '@type': ['Article', 'LearningResource'],
              headline: g.title,
              name: g.title,
              description: g.description,
              url: abs(route),
              mainEntityOfPage: abs(route),
              inLanguage: 'uk',
              datePublished: g.created_at,
              dateModified: g.reviewed_at ?? g.created_at,
              image: assetUrl(g.cover),
              educationalLevel: LEVELS[g.level],
              learningResourceType: 'Довідник',
              isAccessibleForFree: true,
              author: publisher,
              publisher,
              keywords: g.tags.join(', '),
              // кожна структура — термін з назвами українською, латиною й англійською
              about: structures.map((s) => ({
                '@type': 'DefinedTerm',
                name: s.name_uk,
                alternateName: [s.name_la, s.name_en],
                url: `${abs(route)}#${s.id}`,
              })),
              citation: src.map((s) => ({
                '@type': 'CreativeWork',
                name: s.citation,
                url: s.url,
              })),
            },
            crumbs('guide-topic', g.title, route),
          ],
        };
      }),

      deck: decks.map((d) => {
        const route = `deck/${d.id}/`;
        return {
          route,
          title: `${d.title} — флеш-картки з анатомії | ${siteName}`,
          description: d.description,
          image: assetUrl(d.cover),
          lastmod: d.created_at,
          fill: [['data-deck-title', esc(d.title)]],
          ld: [
            {
              '@context': 'https://schema.org',
              '@type': 'LearningResource',
              name: d.title,
              description: d.description,
              url: abs(route),
              inLanguage: 'uk',
              learningResourceType: 'Флеш-картки',
              educationalLevel: LEVELS[d.level],
              isAccessibleForFree: true,
              publisher,
            },
            crumbs('deck', d.title, route),
          ],
        };
      }),

      'atlas-task': atlases.map((a) => {
        const route = `atlas-task/${a.id}/`;
        return {
          route,
          title: `${a.title} — інтерактивний атлас анатомії | ${siteName}`,
          description: a.description,
          image: assetUrl(a.cover ?? a.image),
          lastmod: a.created_at,
          fill: [['data-atlas-title', esc(a.title)]],
          ld: [
            {
              '@context': 'https://schema.org',
              '@type': 'LearningResource',
              name: a.title,
              description: a.description,
              url: abs(route),
              inLanguage: 'uk',
              learningResourceType: 'Інтерактивна вправа',
              educationalLevel: LEVELS[a.level],
              isAccessibleForFree: true,
              publisher,
            },
            crumbs('atlas-task', a.title, route),
          ],
        };
      }),

      'model-3d': models3d.map((m) => {
        const route = `model-3d/${m.id}/`;
        return {
          route,
          title: `${m.title} — 3D-модель анатомії | ${siteName}`,
          description: m.description,
          image: assetUrl(m.cover),
          lastmod: m.created_at,
          fill: [
            ['data-a3-title', esc(m.title)],
            ['data-a3-desc', esc(m.description)],
            // прев'ю видно одразу, ще до скриптів: це найбільший елемент екрана (LCP)
            [
              'data-a3-preview',
              assetPath(m.preview)
                ? `<img src="${esc(assetPath(m.preview)!)}" alt="${esc(m.title)}: 3D-модель" fetchpriority="high" />`
                : '',
            ],
          ],
          ld: [
            {
              '@context': 'https://schema.org',
              '@type': 'LearningResource',
              name: m.title,
              description: m.description,
              url: abs(route),
              inLanguage: 'uk',
              learningResourceType: '3D-модель',
              isAccessibleForFree: true,
              publisher,
            },
            crumbs('model-3d', m.title, route),
          ],
        };
      }),
    };
  }

  return {
    name: 'biomotion:seo',
    apply: 'build',

    configResolved(c) {
      outDir = c.build.outDir;
      base = c.base;
      command = c.command;
    },

    // після html-partials: сторінки вже лежать як dist/<сторінка>/index.html
    closeBundle: {
      order: 'post',
      async handler() {
        if (command !== 'build' || !fs.existsSync(outDir)) return;
        const c = await getContent();
        articles = c.articles;
        articleSources = c.article_sources;
        atlases = c.atlases;
        decks = c.decks;
        guideSources = c.guide_sources;
        guideStructures = c.guide_structures;
        guideTopics = c.guide_topics;
        models3d = c.models3d;
        questions = c.questions;
        quizzes = c.quizzes;
        topics = c.topics;
        anatomyTerms = c.anatomy_terms;
        atlasTargets = c.atlas_targets;
        cards = c.cards;
        structures3d = c.structures3d;
        const assetsDir = path.join(outDir, 'assets');
        assetFiles = fs.existsSync(assetsDir) ? fs.readdirSync(assetsDir) : [];

        const read = (route: string) =>
          fs.readFileSync(path.join(outDir, route, 'index.html'), 'utf-8');
        const write = (route: string, html: string) => {
          const file = path.join(outDir, route, 'index.html');
          fs.mkdirSync(path.dirname(file), { recursive: true });
          fs.writeFileSync(file, html);
        };
        const sitemap: { route: string; lastmod?: string; priority: string }[] =
          [];

        const details = detailPages();
        const graph = buildGraph({
          topics,
          guide_topics: guideTopics,
          guide_structures: guideStructures,
          articles,
          quizzes,
          questions,
          anatomy_terms: anatomyTerms,
          decks,
          cards,
          atlases,
          atlas_targets: atlasTargets,
          models3d,
          structures3d,
        });
        const pages = fs
          .readdirSync(outDir, { withFileTypes: true })
          .filter(
            (d) =>
              d.isDirectory() &&
              fs.existsSync(path.join(outDir, d.name, 'index.html')),
          )
          .map((d) => d.name);

        // 1. Сторінки-шаблони тестів, статей… без id: лишаються для старих адрес ?id=, але не індексуються
        //    Окремі сторінки для кожного запису
        for (const [page, list] of Object.entries(details)) {
          if (!pages.includes(page)) continue;
          const template = read(page);
          // стара адреса /quiz/?id=abc одразу переходить на нову /quiz/abc/ (інші параметри і # зберігаються);
          // невідомий id лишається на шаблоні, і той показує «не знайдено»
          const ids = list.map((p) => p.route.split('/')[1]);
          const redirect = `<script>(function(){var s=new URLSearchParams(location.search),id=s.get('id');if(!id||${JSON.stringify(ids)}.indexOf(id)<0)return;s.delete('id');var q=s.toString();location.replace(${JSON.stringify(`${base}${page}/`)}+encodeURIComponent(id)+'/'+(q?'?'+q:'')+location.hash)})()</script>`;
          write(
            page,
            applyPage(
              template,
              {
                route: `${page}/`,
                title: template.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? '',
                description:
                  template.match(
                    /<meta\s+name="description"\s+content="([^"]*)"/,
                  )?.[1] ?? '',
              },
              true,
            ).replace(
              '<head>',
              `<head>
    ${redirect}`,
            ),
          );
          for (const p of list) {
            // «Пов'язане»: ті самі посилання, що намалює скрипт сторінки
            const related = relatedTo(
              graph,
              PAGE_KIND[page],
              p.route.split('/')[1],
            );
            p.fill = [
              ...(p.fill ?? []),
              ['data-related-list', relatedItemsHtml(related, base)],
            ];
            write(p.route, applyPage(template, p));
            sitemap.push({
              route: p.route,
              lastmod: p.lastmod,
              priority: '0.8',
            });
          }
        }

        // 2. Сторінка 404: GitHub Pages показує dist/404.html для будь-якої неіснуючої адреси
        const notFound = path.join(outDir, NOT_FOUND, 'index.html');
        if (fs.existsSync(notFound)) {
          fs.renameSync(notFound, path.join(outDir, '404.html'));
          fs.rmSync(path.join(outDir, NOT_FOUND), {
            recursive: true,
            force: true,
          });
        }

        // 3. Звичайні сторінки: головна і розділи
        const staticRoutes = [
          '',
          ...pages.filter(
            (p) => !(p in details) && p !== 'assets' && p !== NOT_FOUND,
          ),
        ];
        for (const route of staticRoutes.map((r) => (r ? `${r}/` : ''))) {
          const file = path.join(outDir, route, 'index.html');
          if (!fs.existsSync(file)) continue;
          const html = fs.readFileSync(file, 'utf-8');
          const title = html.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? '';
          const description =
            html.match(/<meta\s+name="description"\s+content="([^"]*)"/)?.[1] ??
            '';
          const ld =
            route === ''
              ? [
                  {
                    '@context': 'https://schema.org',
                    '@type': 'WebSite',
                    name: siteName,
                    alternateName: 'BioMotion — анатомія та біомеханіка руху',
                    url: abs(''),
                    inLanguage: 'uk',
                    description,
                  },
                  {
                    '@context': 'https://schema.org',
                    '@type': 'EducationalOrganization',
                    name: siteName,
                    url: abs(''),
                    logo: abs('apple-touch-icon.png'),
                  },
                ]
              : [];
          // title і опис уже є в HTML (і можуть містити &amp;), тож вставляємо їх як є
          const tags = headTags({
            route,
            title: '\u0000T',
            description: '\u0000D',
            ld,
          })
            .replace('\u0000T', title)
            .replace('\u0000D', description);
          fs.writeFileSync(
            file,
            html.replace('</head>', `  ${tags}\n  </head>`),
          );
          // особисті сторінки (кабінет, помилки) мають <meta name="robots" content="noindex"> — не в sitemap
          if (!/<meta\s+name="robots"\s+content="noindex/.test(html))
            sitemap.push({ route, priority: route === '' ? '1.0' : '0.9' });
        }

        // 4. sitemap.xml і robots.txt
        const today = new Date().toISOString().slice(0, 10);
        fs.writeFileSync(
          path.join(outDir, 'sitemap.xml'),
          `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemap
            .map(
              (u) =>
                `  <url><loc>${esc(abs(u.route))}</loc><lastmod>${u.lastmod ?? today}</lastmod><priority>${u.priority}</priority></url>`,
            )
            .join('\n')}\n</urlset>\n`,
        );
        fs.writeFileSync(
          path.join(outDir, 'robots.txt'),
          `User-agent: *\nAllow: /\n\nSitemap: ${abs('sitemap.xml')}\n`,
        );
        console.log(
          `[seo] ${sitemap.length} сторінок у sitemap.xml (${siteUrl}, base ${base})`,
        );
      },
    },
  };
}
