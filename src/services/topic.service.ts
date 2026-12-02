/** Теми для фільтрів. Supabase: supabase.from('topics').select('id, title').order('position') */
import { select } from '@/db/client';
import type { Topic } from './content.types';

export async function listTopics(): Promise<Topic[]> {
  const rows = await select('topics');
  return [...rows]
    .sort((a, b) => a.position - b.position)
    .map(({ id, title }) => ({ id, title }));
}
