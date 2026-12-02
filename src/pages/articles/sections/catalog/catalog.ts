import { initCatalog } from '@/features/catalog/catalog';
import { renderArticleCard } from '@/components/topic-card/article-card';
import { listArticles } from '@/services/article.service';
import { listTopics } from '@/services/topic.service';
import { qs } from '@/utils/qs';

/** Каталог статей: усі статті з бази, нові першими. */
export async function initArticleCatalog(): Promise<void> {
  const root = qs('#catalog');
  if (!root) return;
  const [items, topics] = await Promise.all([listArticles(), listTopics()]);
  initCatalog({
    root,
    items,
    topics,
    renderCard: renderArticleCard,
    noun: ['стаття', 'статті', 'статей'],
    search: qs<HTMLInputElement>('#qsearch'),
  });
}
