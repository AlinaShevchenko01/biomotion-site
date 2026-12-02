import { initCatalog } from '@/features/catalog/catalog';
import { renderGuideCard } from '@/components/topic-card/guide-card';
import { listGuideTopics } from '@/services/guide.service';
import { listTopics } from '@/services/topic.service';
import { qs } from '@/utils/qs';

/** Каталог тем довідника. */
export async function initGuideCatalog(): Promise<void> {
  const root = qs('#catalog');
  if (!root) return;
  const [items, topics] = await Promise.all([listGuideTopics(), listTopics()]);
  initCatalog({
    root,
    items,
    topics,
    renderCard: renderGuideCard,
    noun: ['тема', 'теми', 'тем'],
    search: qs<HTMLInputElement>('#qsearch'),
  });
}
