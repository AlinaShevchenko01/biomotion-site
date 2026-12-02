/**
 * Локальна база: та сама роль, що й клієнт Supabase.
 * Кожна таблиця — окремий файл у db/tables і вантажиться лише тоді, коли її запитали,
 * як запит до сервера. При переїзді на Supabase:
 *   select('quizzes', { topic_id: 'legs' })  →  supabase.from('quizzes').select('*').match({ topic_id: 'legs' })
 *   fileUrl('quiz-images', 'leg-femur.svg')  →  supabase.storage.from('quiz-images').getPublicUrl('leg-femur.svg')
 */
import type { Bucket, TableName, Tables } from './schema';

const tables = import.meta.glob<Tables[TableName][]>('./tables/*.ts', {
  import: 'rows',
});
const files = import.meta.glob<string>(
  './storage/*/*.{svg,webp,jpg,jpeg,png,avif,glb}',
  {
    query: '?url',
    import: 'default',
  },
);

export async function select<T extends TableName>(
  table: T,
  match: Partial<Tables[T]> = {},
): Promise<Tables[T][]> {
  const load = tables[`./tables/${table}.ts`];
  if (!load) throw new Error(`[db] Таблиці «${table}» немає`);
  const rows = (await load()) as Tables[T][];
  const conditions = Object.entries(match) as [keyof Tables[T], unknown][];
  return rows.filter((row) => conditions.every(([k, v]) => row[k] === v));
}

/** Адреса файлу зі сховища. Якщо файлу немає — undefined (і попередження в консолі). */
export async function fileUrl(
  bucket: Bucket,
  path: string | undefined,
): Promise<string | undefined> {
  if (!path) return undefined;
  const load = files[`./storage/${bucket}/${path}`];
  if (!load) {
    console.warn(`[db] Файлу ${bucket}/${path} немає в src/db/storage`);
    return undefined;
  }
  return load();
}
