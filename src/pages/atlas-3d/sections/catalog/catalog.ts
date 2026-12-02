import { renderModel3dCard } from '@/components/topic-card/model3d-card';
import { initCatalog } from '@/features/catalog/catalog';
import { listModels3d } from '@/services/anatomy3d.service';
import { progress } from '@/services/progress.service';
import { listTopics } from '@/services/topic.service';
import { qs } from '@/utils/qs';

/** Каталог 3D-моделей: усі ділянки з бази, нові першими, з результатом «Знайди м'яз». */
export async function initModelsCatalog(): Promise<void> {
  const root = qs('#catalog');
  if (!root) return;
  const [items, topics, results] = await Promise.all([
    listModels3d(),
    listTopics(),
    progress.getAllModel3dResults(),
  ]);
  initCatalog({
    root,
    items,
    topics,
    renderCard: (m) => renderModel3dCard(m, results[m.id]),
    noun: ['модель', 'моделі', 'моделей'],
    search: qs<HTMLInputElement>('#qsearch'),
  });
}
