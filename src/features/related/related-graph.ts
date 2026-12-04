/**
 * Карта зв'язків між матеріалами: довідник, статті, тести, флеш-картки, атлас і 3D-моделі.
 *
 * Нічого не прописується вручну для кожної сторінки: зв'язки виводяться з даних, тож новий
 * матеріал підхоплюється сам, щойно з'являється в таблиці. Сила зв'язку складається з:
 *   1. прямих посилань у базі: quizzes.article_id / guide_id, guide_topics.quiz_id,
 *      guide_structures.model3d_id;
 *   2. спільних анатомічних структур: назви латиною, англійською й українською з тестів (через
 *      словник anatomy_terms), довідника, карток, атласу і 3D-моделей (напр. «Os femoris» у тесті
 *      і «Femur» у 3D — це одна кістка);
 *   3. теми (topic_id) і суміжних тем (topics.related);
 *   4. близькості рівня складності.
 *
 * Модуль без браузерних залежностей: ним користуються і сторінки (через services/related.service.ts),
 * і збірка (plugins/seo.ts вписує посилання в HTML для пошуковиків).
 */
import type {
  AnatomyTermRow,
  ArticleBlock,
  ArticleRow,
  AtlasRow,
  AtlasTargetRow,
  CardRow,
  DeckRow,
  GuideStructureRow,
  GuideTopicRow,
  Level,
  Model3dRow,
  QuestionRow,
  QuizRow,
  Structure3dRow,
  TopicRow,
} from '../../db/schema';

export type RelKind =
  'guide' | 'article' | 'quiz' | 'deck' | 'atlas' | 'model3d';

/** Порядок у блоці «Пов'язане»: від теорії до практики */
export const KIND_ORDER: RelKind[] = [
  'guide',
  'article',
  'deck',
  'quiz',
  'atlas',
  'model3d',
];

/** Папка сторінки запису: /<папка>/<id>/ */
export const KIND_PAGE: Record<RelKind, string> = {
  guide: 'guide-topic',
  article: 'article',
  quiz: 'quiz',
  deck: 'deck',
  atlas: 'atlas-task',
  model3d: 'model-3d',
};

export const KIND_LABEL: Record<RelKind, string> = {
  guide: 'Довідник',
  article: 'Стаття',
  quiz: 'Тест',
  deck: 'Флеш-картки',
  atlas: 'Атлас',
  model3d: '3D-модель',
};

/** Що робити з матеріалом — підпис кнопки */
export const KIND_ACTION: Record<RelKind, string> = {
  guide: 'Читати',
  article: 'Читати',
  quiz: 'Пройти тест',
  deck: 'Повторити',
  atlas: 'Знайти на схемі',
  model3d: 'Знайти в 3D',
};

export const pagePath = (kind: RelKind, id: string): string =>
  `/${KIND_PAGE[kind]}/${encodeURIComponent(id)}/`;

/** Таблиці, з яких будується карта */
export interface RelTables {
  topics: TopicRow[];
  guide_topics: GuideTopicRow[];
  guide_structures: GuideStructureRow[];
  articles: ArticleRow[];
  quizzes: QuizRow[];
  questions: QuestionRow[];
  anatomy_terms: AnatomyTermRow[];
  decks: DeckRow[];
  cards: CardRow[];
  atlases: AtlasRow[];
  atlas_targets: AtlasTargetRow[];
  models3d: Model3dRow[];
  structures3d: Structure3dRow[];
}

export interface RelNode {
  kind: RelKind;
  id: string;
  topicId: string;
  level: Level;
  title: string;
  description: string;
  /** Анатомічні структури, яких стосується матеріал (нормалізовані назви) */
  keys: Set<string>;
  /** Прямі посилання з бази: "kind:id" */
  direct: Set<string>;
}

export interface RelatedItem {
  kind: RelKind;
  id: string;
  title: string;
  description: string;
  level: Level;
  /** Адреса від кореня сайту без base: /quiz/x/ */
  path: string;
  score: number;
  /** Наступна тема довідника в порядку навчання */
  next?: boolean;
}

export interface RelGraph {
  nodes: Map<string, RelNode>;
  /** Суміжні теми (в обидва боки) */
  near: Map<string, Set<string>>;
  /** Наступна тема довідника за position: id → id */
  nextGuide: Map<string, string>;
  tables: RelTables;
}

const nodeKey = (kind: RelKind, id: string) => `${kind}:${id}`;

/* ---------- Назви структур ---------- */

/** Службові слова, які не розрізняють структури: «m. rectus femoris» = «Rectus femoris muscle» */
const STOP = new Set([
  'm',
  'mm',
  'musculus',
  'musculi',
  'muscle',
  'muscles',
  'os',
  'ossa',
  'bone',
  'bones',
  'of',
  'the',
]);

/**
 * Нормалізовані ключі назви. «Плечова кістка (humerus)» → ['плечова кістка', 'humeru'];
 * «Metatarsal bones» і «ossa metatarsi»/«Metatarsals» → 'metatarsal'/'metatarsi'.
 */
export function structureKeys(...names: (string | undefined)[]): string[] {
  const out = new Set<string>();
  const add = (raw: string) => {
    const words = raw
      .toLowerCase()
      .replace(/[’'`]/g, '')
      .split(/[^a-zа-яіїєґ]+/)
      .filter((w) => w && !STOP.has(w))
      // однина/множина латиною й англійською: metatarsals → metatarsal
      .map((w) =>
        /^[a-z]+$/.test(w) && w.length > 4 ? w.replace(/s$/, '') : w,
      );
    const key = words.join(' ');
    if (key.length >= 3) out.add(key);
  };
  for (const name of names) {
    if (!name) continue;
    // латина в дужках — окрема назва
    const inParens = [...name.matchAll(/\(([^)]+)\)/g)].map((m) => m[1]);
    const outside = name.replace(/\([^)]*\)/g, ' ');
    [outside, ...inParens]
      .flatMap((n) => n.split(/[,;]/))
      .forEach((n) => add(n));
  }
  return [...out];
}

/** Терміни, позначені в тексті питання: {{id|форма}} */
const termIdsIn = (text: string) =>
  [...text.matchAll(/\{\{([^|}]+)\|/g)].map((m) => m[1]);

/** id термінів, яких стосується питання: правильна відповідь і терміни в тексті */
export function questionTermIds(q: QuestionRow): string[] {
  const right = q.option_terms?.[q.correct_index];
  return [
    ...termIdsIn(q.text),
    ...(right ? (Array.isArray(right) ? right : [right]) : []),
  ];
}

export function termKeys(t: RelTables, termIds: string[]): string[] {
  const byId = new Map(t.anatomy_terms.map((a) => [a.id, a]));
  return termIds.flatMap((id) => {
    const a = byId.get(id);
    return a ? structureKeys(a.name_la, a.name_en, a.name_uk) : [];
  });
}

export const intersects = (a: Set<string>, keys: string[]) =>
  keys.some((k) => a.has(k));

/* ---------- Побудова карти ---------- */

export function buildGraph(t: RelTables): RelGraph {
  const nodes = new Map<string, RelNode>();
  const add = (
    kind: RelKind,
    row: {
      id: string;
      topic_id: string;
      level: Level;
      title: string;
      description: string;
    },
    keys: string[] = [],
    direct: [RelKind, string | undefined][] = [],
  ) =>
    nodes.set(nodeKey(kind, row.id), {
      kind,
      id: row.id,
      topicId: row.topic_id,
      level: row.level,
      title: row.title,
      description: row.description,
      keys: new Set(keys),
      direct: new Set(
        direct.filter(([, id]) => id).map(([k, id]) => nodeKey(k, id!)),
      ),
    });

  for (const g of t.guide_topics) {
    const ss = t.guide_structures.filter((s) => s.guide_id === g.id);
    add(
      'guide',
      g,
      ss.flatMap((s) => structureKeys(s.name_la, s.name_en, s.name_uk)),
      [
        ['quiz', g.quiz_id],
        ...ss.map((s): [RelKind, string | undefined] => [
          'model3d',
          s.model3d_id,
        ]),
      ],
    );
  }
  for (const a of t.articles) add('article', a);
  for (const q of t.quizzes) {
    const qs = t.questions.filter((x) => x.quiz_id === q.id);
    if (!qs.length) continue; // тест без питань не показується на сайті
    add('quiz', q, termKeys(t, qs.flatMap(questionTermIds)), [
      ['article', q.article_id],
      ['guide', q.guide_id],
    ]);
  }
  for (const d of t.decks) {
    const cs = t.cards.filter((c) => c.deck_id === d.id);
    if (!cs.length) continue;
    add(
      'deck',
      d,
      cs.flatMap((c) => structureKeys(c.term, c.subtitle)),
    );
  }
  for (const a of t.atlases) {
    const ts = t.atlas_targets.filter((x) => x.atlas_id === a.id);
    add(
      'atlas',
      a,
      ts.flatMap((x) => structureKeys(x.name)),
    );
  }
  for (const m of t.models3d) {
    const own = [m.id, ...(m.includes ?? [])];
    add(
      'model3d',
      m,
      t.structures3d
        .filter((s) => own.includes(s.model_id))
        .flatMap((s) => structureKeys(s.name_la, s.name_en, s.name_uk)),
    );
  }

  const near = new Map<string, Set<string>>();
  const link = (a: string, b: string) =>
    near.set(a, (near.get(a) ?? new Set()).add(b));
  for (const topic of t.topics)
    for (const r of topic.related ?? []) {
      link(topic.id, r);
      link(r, topic.id);
    }

  const steps = t.guide_topics
    .filter((g) => g.position != null)
    .sort((a, b) => a.position! - b.position!);
  const nextGuide = new Map(
    steps.slice(1).map((g, i) => [steps[i].id, g.id] as const),
  );

  return { nodes, near, nextGuide, tables: t };
}

const LEVEL_N: Record<Level, number> = { b: 0, m: 1, a: 2 };

/** Наскільки матеріал b пов'язаний з a. 0 — не пов'язаний */
export function relationScore(g: RelGraph, a: RelNode, b: RelNode): number {
  let score = 0;
  if (
    a.direct.has(nodeKey(b.kind, b.id)) ||
    b.direct.has(nodeKey(a.kind, a.id))
  )
    score += 100;
  if (a.keys.size && b.keys.size) {
    let shared = 0;
    a.keys.forEach((k) => b.keys.has(k) && shared++);
    // частка спільних структур від меншого з двох наборів
    if (shared)
      score += 10 + 40 * (shared / Math.min(a.keys.size, b.keys.size));
  }
  if (a.topicId === b.topicId) score += 20;
  else if (g.near.get(a.topicId)?.has(b.topicId)) score += 8;
  if (!score) return 0;
  return score - 3 * Math.abs(LEVEL_N[a.level] - LEVEL_N[b.level]);
}

export interface RelatedOptions {
  /** Скільки всього (за замовчуванням 6) */
  limit?: number;
  /** Скільки матеріалів одного виду (за замовчуванням 2; спершу береться по одному кожного виду) */
  perKind?: number;
  /** Лише ці види */
  kinds?: RelKind[];
  /** Не показувати ці записи ("kind:id") */
  exclude?: string[];
  /** Додатковий бал (напр. складніший тест після гарного результату) */
  bonus?: (node: RelNode, from: RelNode) => number;
}

/** Пов'язані матеріали інших видів і того самого виду (крім самого запису), від теорії до практики */
export function relatedTo(
  g: RelGraph,
  kind: RelKind,
  id: string,
  opts: RelatedOptions = {},
): RelatedItem[] {
  const from = g.nodes.get(nodeKey(kind, id));
  if (!from) return [];
  const { limit = 6, perKind = 2 } = opts;
  const exclude = new Set([nodeKey(kind, id), ...(opts.exclude ?? [])]);

  const scored = [...g.nodes.values()]
    .filter(
      (n) =>
        !exclude.has(nodeKey(n.kind, n.id)) &&
        (!opts.kinds || opts.kinds.includes(n.kind)),
    )
    .map((n) => ({
      n,
      score: relationScore(g, from, n) + (opts.bonus?.(n, from) ?? 0),
    }))
    .filter((x) => x.score > 0)
    .sort(
      (a, b) => b.score - a.score || a.n.title.localeCompare(b.n.title, 'uk'),
    );

  // спершу найкращий матеріал кожного виду, потім — решта за силою зв'язку
  const picked: typeof scored = [];
  const count = new Map<RelKind, number>();
  const take = (x: (typeof scored)[number]) => {
    picked.push(x);
    count.set(x.n.kind, (count.get(x.n.kind) ?? 0) + 1);
  };
  for (const x of scored)
    if (picked.length < limit && !count.has(x.n.kind)) take(x);
  for (const x of scored)
    if (
      picked.length < limit &&
      !picked.includes(x) &&
      (count.get(x.n.kind) ?? 0) < perKind
    )
      take(x);

  // у довіднику першим іде наступна тема в порядку навчання
  const nextId = kind === 'guide' ? g.nextGuide.get(id) : undefined;
  const nextNode = nextId ? g.nodes.get(nodeKey('guide', nextId)) : undefined;
  const first =
    nextNode &&
    !exclude.has(nodeKey('guide', nextNode.id)) &&
    (!opts.kinds || opts.kinds.includes('guide'))
      ? [{ n: nextNode, score: relationScore(g, from, nextNode), next: true }]
      : [];
  const rest = picked
    .filter((x) => x.n !== nextNode)
    .slice(0, limit - first.length)
    .sort(
      (a, b) =>
        KIND_ORDER.indexOf(a.n.kind) - KIND_ORDER.indexOf(b.n.kind) ||
        b.score - a.score,
    )
    .map((x) => ({ ...x, next: false }));

  return [...first, ...rest].map(({ n, score, next }) => ({
    kind: n.kind,
    id: n.id,
    title: n.title,
    description: n.description,
    level: n.level,
    path: pagePath(n.kind, n.id),
    score: Math.round(score),
    ...(next && { next }),
  }));
}

/* ---------- Що повторити після помилок ---------- */

export interface ReviewTarget {
  kind: RelKind;
  /** Куди саме: розділ статті, структура довідника, структура 3D-моделі */
  path: string;
  /** «Скелет людини → Стегнова кістка» */
  title: string;
  /** Матеріал, до якого веде посилання */
  parentTitle: string;
  /** Скільки помилок стосується цього місця */
  count: number;
}

/** Слова тексту для пошуку схожого розділу: перші 5 літер слів від 4 літер («креатинфосфату» → «креат») */
const stems = (text: string) =>
  new Set(
    text
      .toLowerCase()
      .replace(/\{\{[^|}]+\|([^}]+)\}\}/g, '$1')
      .split(/[^a-zа-яіїєґ0-9]+/)
      .filter((w) => w.length >= 4)
      .map((w) => w.slice(0, 5)),
  );

const blockText = (b: ArticleBlock): string => {
  switch (b.type) {
    case 'h2':
    case 'p':
    case 'note':
      return b.text;
    case 'ul':
      return b.items.join(' ');
    case 'table':
      return [b.caption ?? '', ...b.head, ...b.rows.flat()].join(' ');
    case 'figure':
      return b.caption;
  }
};

/** Розділи тексту (за заголовками h2) з тими самими id, що й на сторінці: section-1, section-2… */
function sectionsOf(blocks: ArticleBlock[], from = 0) {
  const out: { id: string; title: string; words: Set<string> }[] = [];
  let n = from;
  for (const b of blocks) {
    if (b.type === 'h2')
      out.push({ id: `section-${++n}`, title: b.text, words: new Set() });
    const cur = out[out.length - 1];
    if (cur) stems(blockText(b)).forEach((w) => cur.words.add(w));
  }
  return out;
}

/** Розділ, найбільше схожий на питання (з вагою рідкісних слів). null — нічого певного */
function bestSection(
  sections: ReturnType<typeof sectionsOf>,
  text: string,
): (typeof sections)[number] | null {
  const words = stems(text);
  let best: (typeof sections)[number] | null = null;
  let bestScore = 0;
  for (const s of sections) {
    let score = 0;
    words.forEach((w) => {
      if (!s.words.has(w)) return;
      const df = sections.filter((x) => x.words.has(w)).length;
      score += Math.log(1 + sections.length / df);
    });
    if (score > bestScore) [best, bestScore] = [s, score];
  }
  return bestScore >= 2 ? best : null;
}

/** Що саме не вдалося: питання тестів, картки («сумніваюсь»/«пропустити»), структури атласу */
export interface ReviewRefs {
  questions?: string[];
  cards?: string[];
  atlasTargets?: string[];
  /** Не радити сам матеріал, з якого прийшли ("kind:id") */
  exclude?: string;
}

/**
 * Куди повернутися після помилок: конкретні структури довідника і 3D, розділи статті чи теми,
 * колоди карток і вправи атласу з тими самими структурами. Найважливіше — те, чого стосується найбільше помилок.
 */
export function reviewTargets(g: RelGraph, refs: ReviewRefs): ReviewTarget[] {
  const t = g.tables;
  const targets = new Map<string, ReviewTarget>();
  const skip = refs.exclude && g.nodes.get(refs.exclude);
  const skipPath = skip ? pagePath(skip.kind, skip.id) : '';
  /** Кожна помилка рахується для місця один раз */
  const hit = (seen: Set<string>, x: Omit<ReviewTarget, 'count'>) => {
    if (seen.has(x.path) || x.path.split(/[#?]/)[0] === skipPath) return;
    seen.add(x.path);
    const cur = targets.get(x.path);
    if (cur) cur.count++;
    else targets.set(x.path, { ...x, count: 1 });
  };

  const guideSections = new Map(
    t.guide_topics.map((gt) => {
      const introH2 = gt.intro.filter((b) => b.type === 'h2').length;
      return [
        gt.id,
        [...sectionsOf(gt.intro), ...sectionsOf(gt.body, introH2)],
      ];
    }),
  );
  const articleSections = new Map(
    t.articles.map((a) => [a.id, sectionsOf(a.body)]),
  );

  /** Структура в довіднику (номер на схемі), у 3D-моделі, картках і атласі. true — знайдено в теорії */
  const byKeys = (seen: Set<string>, keys: string[]): boolean => {
    if (!keys.length) return false;
    let found = false;
    for (const s of t.guide_structures) {
      if (
        !intersects(
          new Set(structureKeys(s.name_la, s.name_en, s.name_uk)),
          keys,
        )
      )
        continue;
      const gt = t.guide_topics.find((x) => x.id === s.guide_id);
      if (!gt) continue;
      hit(seen, {
        kind: 'guide',
        path: `${pagePath('guide', gt.id)}#${s.id}`,
        title: s.name_uk,
        parentTitle: gt.title,
      });
      found = true;
    }
    // у «Все тіло» ті самі структури, тож беремо модель ділянки — вона менша й відкривається швидше
    const s3 = t.structures3d.find((s) =>
      intersects(new Set(structureKeys(s.name_la, s.name_en, s.name_uk)), keys),
    );
    const model = s3 && t.models3d.find((m) => m.id === s3.model_id);
    if (s3 && model)
      hit(seen, {
        kind: 'model3d',
        path: `${pagePath('model3d', model.id)}?s=${encodeURIComponent(s3.id)}`,
        title: s3.name_uk,
        parentTitle: model.title,
      });
    for (const n of g.nodes.values())
      if ((n.kind === 'deck' || n.kind === 'atlas') && intersects(n.keys, keys))
        hit(seen, {
          kind: n.kind,
          path: pagePath(n.kind, n.id),
          title: n.title,
          parentTitle: n.title,
        });
    return found;
  };

  for (const qid of refs.questions ?? []) {
    const q = t.questions.find((x) => x.id === qid);
    if (!q) continue;
    const seen = new Set<string>();
    if (byKeys(seen, termKeys(t, questionTermIds(q)))) continue;

    // Розділ статті чи теми довідника, до якої цей тест
    const quiz = t.quizzes.find((x) => x.id === q.quiz_id);
    if (!quiz) continue;
    const text = [q.text, q.options[q.correct_index], q.explanation].join(' ');
    const pairs: [
      RelKind,
      string | undefined,
      Map<string, ReturnType<typeof sectionsOf>>,
      string | undefined,
    ][] = [
      [
        'article',
        quiz.article_id,
        articleSections,
        t.articles.find((a) => a.id === quiz.article_id)?.title,
      ],
      [
        'guide',
        quiz.guide_id,
        guideSections,
        t.guide_topics.find((x) => x.id === quiz.guide_id)?.title,
      ],
    ];
    for (const [kind, id, sections, parentTitle] of pairs) {
      if (!id || !parentTitle) continue;
      const sec = bestSection(sections.get(id) ?? [], text);
      hit(seen, {
        kind,
        path: pagePath(kind, id) + (sec ? `#${sec.id}` : ''),
        title: sec ? sec.title : parentTitle,
        parentTitle,
      });
    }
  }
  for (const id of refs.cards ?? []) {
    const c = t.cards.find((x) => x.id === id);
    if (c) byKeys(new Set(), structureKeys(c.term, c.subtitle));
  }
  for (const id of refs.atlasTargets ?? []) {
    const a = t.atlas_targets.find((x) => x.id === id);
    if (a) byKeys(new Set(), structureKeys(a.name));
  }

  const rank: Record<RelKind, number> = {
    guide: 0,
    article: 0,
    deck: 1,
    model3d: 2,
    atlas: 3,
    quiz: 4,
  };
  return [...targets.values()].sort(
    (a, b) => b.count - a.count || rank[a.kind] - rank[b.kind],
  );
}
