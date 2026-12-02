import { initCatalog } from '@/features/catalog/catalog';
import { renderExerciseCard } from '@/components/topic-card/exercise-card';
import { listExercises } from '@/services/exercise.service';
import { listTopics } from '@/services/topic.service';
import { qs } from '@/utils/qs';

/** Каталог вправ: усі вправи з бази, нові першими. */
export async function initExerciseCatalog(): Promise<void> {
  const root = qs('#catalog');
  if (!root) return;
  const [items, topics] = await Promise.all([listExercises(), listTopics()]);
  initCatalog({
    root,
    items,
    topics,
    renderCard: renderExerciseCard,
    noun: ['вправа', 'вправи', 'вправ'],
    search: qs<HTMLInputElement>('#qsearch'),
  });
}
