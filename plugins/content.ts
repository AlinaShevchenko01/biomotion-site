/**
 * Звідки береться контент під час збірки: з файлів src/db/tables (локально) або з Supabase.
 *
 *   CONTENT_SOURCE=supabase  — таблиці завантажуються з Supabase один раз на збірку.
 *     Сайт отримує їх так само, як раніше отримував файли: модуль src/db/tables/<таблиця>.ts
 *     підміняється на `export const rows = [...]` з даними з бази. Сторінки, сервіси і plugins/seo.ts
 *     цього не помічають, тож SEO-сторінки (пререндер) будуються з бази.
 *     Якщо Supabase недоступний, збірка падає — краще не викласти сайт, ніж викласти порожній.
 *   CONTENT_SOURCE=local (за замовчуванням) — як раніше, дані з src/db/tables/*.ts (зручно для розробки без інтернету).
 *
 * Ключі: SUPABASE_URL і SUPABASE_ANON_KEY (або ті самі з префіксом VITE_). Anon-ключ публічний за задумом:
 * читати контент дозволяють правила доступу (RLS) у базі, змінювати — лише адміністратор.
 */
import { createClient } from '@supabase/supabase-js';
import type { Plugin } from 'vite';
import type { TableName, Tables } from '../src/db/schema';
import { rows as anatomy_sources } from '../src/db/tables/anatomy_sources';
import { rows as anatomy_terms } from '../src/db/tables/anatomy_terms';
import { rows as article_sources } from '../src/db/tables/article_sources';
import { rows as articles } from '../src/db/tables/articles';
import { rows as atlas_targets } from '../src/db/tables/atlas_targets';
import { rows as atlases } from '../src/db/tables/atlases';
import { rows as cards } from '../src/db/tables/cards';
import { rows as decks } from '../src/db/tables/decks';
import { rows as exercise_muscles } from '../src/db/tables/exercise_muscles';
import { rows as exercise_sources } from '../src/db/tables/exercise_sources';
import { rows as exercises } from '../src/db/tables/exercises';
import { rows as guide_sources } from '../src/db/tables/guide_sources';
import { rows as guide_structures } from '../src/db/tables/guide_structures';
import { rows as guide_topics } from '../src/db/tables/guide_topics';
import { rows as models3d } from '../src/db/tables/models3d';
import { rows as questions } from '../src/db/tables/questions';
import { rows as quizzes } from '../src/db/tables/quizzes';
import { rows as structures3d } from '../src/db/tables/structures3d';
import { rows as topics } from '../src/db/tables/topics';

export type Content = { [T in TableName]: Tables[T][] };

/** Дані з файлів src/db/tables — їх же скрипт npm run db:seed переносить у базу */
export const localContent: Content = {
  topics,
  quizzes,
  questions,
  decks,
  cards,
  articles,
  article_sources,
  atlases,
  atlas_targets,
  models3d,
  structures3d,
  anatomy_sources,
  anatomy_terms,
  guide_topics,
  guide_structures,
  guide_sources,
  exercises,
  exercise_muscles,
  exercise_sources,
};

export const TABLES = Object.keys(localContent) as TableName[];

/** Службові колонки бази, яких немає в схемі сайту */
const SERVICE_COLUMNS = new Set(['seq', 'published']);

/** null з бази → відсутнє поле, як у файлах (необов'язкові поля в схемі позначені «?») */
function clean(row: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(row))
    if (v !== null && !SERVICE_COLUMNS.has(k)) out[k] = v;
  return out;
}

export interface ContentEnv {
  CONTENT_SOURCE?: string;
  SUPABASE_URL?: string;
  SUPABASE_ANON_KEY?: string;
  VITE_SUPABASE_URL?: string;
  VITE_SUPABASE_ANON_KEY?: string;
}

const PAGE = 1000;

export async function fetchContent(url: string, key: string): Promise<Content> {
  const db = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const entries = await Promise.all(
    TABLES.map(async (table) => {
      const all: Record<string, unknown>[] = [];
      // PostgREST віддає не більше 1000 рядків за раз
      for (let from = 0; ; from += PAGE) {
        const { data, error } = await db
          .from(table)
          .select('*')
          .order('seq')
          .range(from, from + PAGE - 1);
        if (error)
          throw new Error(
            `[content] Таблиця «${table}» не завантажилась із Supabase: ${error.message}`,
          );
        all.push(...data.map(clean));
        if (data.length < PAGE) break;
      }
      return [table, all] as const;
    }),
  );
  return Object.fromEntries(entries) as unknown as Content;
}

let pending: Promise<Content> | null = null;
let settings: { source: 'local' | 'supabase'; url?: string; key?: string } = {
  source: 'local',
};

/** Налаштувати джерело (викликається з vite.config.js до решти плагінів) */
export function configureContent(env: ContentEnv): typeof settings {
  const url = env.SUPABASE_URL || env.VITE_SUPABASE_URL;
  const key = env.SUPABASE_ANON_KEY || env.VITE_SUPABASE_ANON_KEY;
  const source = env.CONTENT_SOURCE === 'supabase' ? 'supabase' : 'local';
  if (source === 'supabase' && (!url || !key))
    throw new Error(
      '[content] CONTENT_SOURCE=supabase, але не задано SUPABASE_URL і SUPABASE_ANON_KEY',
    );
  settings = { source, url, key };
  pending = null;
  return settings;
}

/** Увесь контент для збірки: один запит до бази на всю збірку */
export function getContent(): Promise<Content> {
  if (settings.source === 'local') return Promise.resolve(localContent);
  pending ??= fetchContent(settings.url!, settings.key!).then((c) => {
    const counts = TABLES.map((t) => `${t} ${c[t].length}`).join(', ');
    console.log(`[content] Контент із Supabase: ${counts}`);
    return c;
  });
  return pending;
}

/** Підміняє модулі src/db/tables/<таблиця>.ts даними з Supabase */
export function content(): Plugin {
  return {
    name: 'biomotion:content',
    enforce: 'pre',
    async load(id) {
      if (settings.source !== 'supabase') return null;
      const m = /[\\/]src[\\/]db[\\/]tables[\\/](\w+)\.ts$/.exec(
        id.split('?')[0],
      );
      if (!m || !TABLES.includes(m[1] as TableName)) return null;
      const data = await getContent();
      return `export const rows = ${JSON.stringify(data[m[1] as TableName])};`;
    },
  };
}
