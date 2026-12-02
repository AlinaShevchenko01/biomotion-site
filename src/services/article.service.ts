/**
 * Статті. Сторінки отримують дані лише звідси.
 * Supabase: from('articles').select('*') і from('article_sources').select('*').eq('article_id', id).order('position')
 */
import type { ArticleBlock, ArticleRow } from '@/db/schema';
import { fileUrl, select } from '@/db/client';
import { newestFirst, toCatalogItem, withCover } from './catalog.mapper';
import type { Article, ArticleMeta } from './content.types';

/** Середня швидкість читання, слів за хвилину */
const WORDS_PER_MINUTE = 180;

const blockText = (b: ArticleBlock): string => {
  switch (b.type) {
    case 'ul':
      return b.items.join(' ');
    case 'table':
      return [b.caption ?? '', ...b.head, ...b.rows.flat()].join(' ');
    case 'figure':
      return b.caption;
    default:
      return b.text;
  }
};

/** Шлях до картинки в бакеті article-images → URL файлу */
const resolveBlock = async (b: ArticleBlock): Promise<ArticleBlock> =>
  b.type === 'figure'
    ? { ...b, image: (await fileUrl('article-images', b.image)) ?? '' }
    : b;

const readingMinutes = (row: ArticleRow) => {
  const words = [row.lead, ...row.body.map(blockText)]
    .join(' ')
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.round(words / WORDS_PER_MINUTE));
};

const toMeta = (row: ArticleRow): ArticleMeta => ({
  ...toCatalogItem(row),
  readingMinutes: readingMinutes(row),
});

export async function listArticles(): Promise<ArticleMeta[]> {
  const rows = await select('articles');
  return (await Promise.all(rows.map((r) => withCover(toMeta(r), r)))).sort(
    newestFirst,
  );
}

export async function getArticle(id: string): Promise<Article | null> {
  const [[row], sources] = await Promise.all([
    select('articles', { id }),
    select('article_sources', { article_id: id }),
  ]);
  if (!row) return null;
  return {
    ...toMeta(row),
    lead: row.lead,
    body: await Promise.all(row.body.map(resolveBlock)),
    reviewedAt: row.reviewed_at,
    sources: [...sources]
      .sort((a, b) => a.position - b.position)
      .map((s) => ({
        n: s.position,
        kind: s.kind,
        citation: s.citation,
        url: s.url,
        pubmed: s.pubmed,
      })),
  };
}

/** Скільки джерел стоїть за всіма статтями і скільки з них — метааналізи та систематичні огляди */
export async function getSourceStats(): Promise<{
  total: number;
  synthesis: number;
}> {
  const rows = await select('article_sources');
  const unique = new Map(rows.map((r) => [r.url, r.kind]));
  return {
    total: unique.size,
    synthesis: [...unique.values()].filter(
      (k) => k === 'meta-analysis' || k === 'systematic-review',
    ).length,
  };
}
