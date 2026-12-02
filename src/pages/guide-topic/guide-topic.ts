import { initRelated } from '@/components/related/related';
import { initLightbox } from '@/components/lightbox/lightbox';
import { initLayout } from '@/core/layout';
import { getGuideTopic } from '@/services/guide.service';
import { getQuiz } from '@/services/quiz.service';
import { listTopics } from '@/services/topic.service';
import { pageId } from '@/utils/query-param';
import {
  renderGuideQuiz,
  renderGuideTopic,
  showGuideError,
} from './sections/content/content';

initLayout();
initLightbox(document.querySelector('[data-post-body]') ?? document);

async function start(): Promise<void> {
  const id = pageId();
  const [guide, topics] = await Promise.all([getGuideTopic(id), listTopics()]);
  if (!guide) return showGuideError();
  renderGuideTopic(
    guide,
    topics.find((t) => t.id === guide.topicId),
  );
  initRelated('guide', guide.id);
  const quiz = guide.quizId ? await getQuiz(guide.quizId) : null;
  if (quiz) renderGuideQuiz(quiz);
}

void start();
