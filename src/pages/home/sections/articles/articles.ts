import { renderArticleCard } from '@/components/topic-card/article-card';
import { listArticles } from '@/services/article.service';
import { listTopics } from '@/services/topic.service';
import { qs } from '@/utils/qs';

/** Скільки нових статей показувати на головній */
const HOME_LIMIT = 3;

/** «Нові статті» на головній: останні статті з бази. Якщо статей немає — розділ лишається прихованим. */
export async function initHomeArticles(): Promise<void> {
  const section = qs('#articles');
  const grid = qs('[data-home-articles]');
  if (!section || !grid) return;
  const [articles, topics] = await Promise.all([listArticles(), listTopics()]);
  if (!articles.length) return;
  grid.append(
    ...articles.slice(0, HOME_LIMIT).map((a) =>
      renderArticleCard(
        a,
        topics.find((t) => t.id === a.topicId),
      ),
    ),
  );
  section.hidden = false;
}
