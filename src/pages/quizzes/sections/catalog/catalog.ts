import { initCatalog } from '@/features/catalog/catalog';
import { renderQuizCard } from '@/components/topic-card/quiz-card';
import { listQuizzes } from '@/services/quiz.service';
import { listTopics } from '@/services/topic.service';
import { progress } from '@/services/progress.service';
import { qs } from '@/utils/qs';

/** Каталог тестів: усі тести з бази, нові першими, з результатом, якщо тест уже проходили. */
export async function initQuizCatalog(): Promise<void> {
  const root = qs('#catalog');
  if (!root) return;
  const [items, topics, results] = await Promise.all([
    listQuizzes(),
    listTopics(),
    progress.getAllQuizResults(),
  ]);
  initCatalog({
    root,
    items,
    topics,
    renderCard: (quiz) => renderQuizCard(quiz, results[quiz.id]),
    noun: ['тест', 'тести', 'тестів'],
    search: qs<HTMLInputElement>('#qsearch'),
  });
}
