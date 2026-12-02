import { initCatalog } from '@/features/catalog/catalog';
import { renderAtlasCard } from '@/components/topic-card/atlas-card';
import { listAtlases } from '@/services/atlas.service';
import { progress } from '@/services/progress.service';
import { listTopics } from '@/services/topic.service';
import { qs } from '@/utils/qs';

/** Каталог атласу: усі вправи з бази, нові першими, з останнім результатом. */
export async function initAtlasCatalog(): Promise<void> {
  const root = qs('#catalog');
  if (!root) return;
  const [items, topics, results] = await Promise.all([
    listAtlases(),
    listTopics(),
    progress.getAllAtlasResults(),
  ]);
  initCatalog({
    root,
    items,
    topics,
    renderCard: (atlas) => renderAtlasCard(atlas, results[atlas.id]),
    noun: ['вправа', 'вправи', 'вправ'],
    search: qs<HTMLInputElement>('#qsearch'),
  });
}
