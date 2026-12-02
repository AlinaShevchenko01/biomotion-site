import { initRelated } from '@/components/related/related';
import { initLightbox } from '@/components/lightbox/lightbox';
import { initLayout } from '@/core/layout';
import { getArticle } from '@/services/article.service';
import { getArticleQuiz } from '@/services/quiz.service';
import { listTopics } from '@/services/topic.service';
import { pageId } from '@/utils/query-param';
import {
  renderArticle,
  renderArticleQuiz,
  showArticleError,
} from './sections/content/content';

initLayout();
initLightbox(document.querySelector('[data-post-body]') ?? document);

async function start(): Promise<void> {
  const id = pageId();
  const [article, topics, quiz] = await Promise.all([
    getArticle(id),
    listTopics(),
    getArticleQuiz(id),
  ]);
  if (!article) return showArticleError();
  renderArticle(
    article,
    topics.find((t) => t.id === article.topicId),
  );
  if (quiz) renderArticleQuiz(quiz);
  initRelated('article', article.id);
}

void start();
