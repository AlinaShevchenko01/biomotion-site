import { fileUrl } from '@/db/client';
import type {
  AtlasRow,
  DeckRow,
  ExerciseRow,
  GuideTopicRow,
  Model3dRow,
  QuizRow,
} from '@/db/schema';
import type { CatalogItem } from './content.types';

/** Рядок каталогу з бази → дані для сторінки */
export const toCatalogItem = (
  row: QuizRow | DeckRow | AtlasRow | Model3dRow | GuideTopicRow | ExerciseRow,
): CatalogItem => ({
  id: row.id,
  topicId: row.topic_id,
  level: row.level,
  title: row.title,
  description: row.description,
  icon: row.icon,
  tags: row.tags,
  coverCredit: row.cover_credit,
  addedAt: row.created_at,
});

/** Нове — першим, з однаковою датою — за назвою */
export const newestFirst = (a: CatalogItem, b: CatalogItem) =>
  b.addedAt.localeCompare(a.addedAt) || a.title.localeCompare(b.title, 'uk');

/** Групує рядки за полем (напр. питання за quiz_id) */
export function groupBy<T, K extends keyof T>(
  rows: T[],
  key: K,
): Map<T[K], T[]> {
  const map = new Map<T[K], T[]>();
  rows.forEach((r) => map.set(r[key], [...(map.get(r[key]) ?? []), r]));
  return map;
}

/** Підставляє URL обкладинки зі сховища covers */
export const withCover = async <T extends CatalogItem>(
  item: T,
  row: QuizRow | DeckRow | AtlasRow | Model3dRow | GuideTopicRow | ExerciseRow,
): Promise<T> => ({ ...item, cover: await fileUrl('covers', row.cover) });
