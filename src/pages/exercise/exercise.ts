import { initLightbox } from '@/components/lightbox/lightbox';
import { initLayout } from '@/core/layout';
import { getExercise } from '@/services/exercise.service';
import { listTopics } from '@/services/topic.service';
import { pageId } from '@/utils/query-param';
import {
  renderExercise,
  showExerciseError,
} from './sections/content/content';

initLayout();
initLightbox(document.querySelector('[data-post-body]') ?? document);

async function start(): Promise<void> {
  const id = pageId();
  const [exercise, topics] = await Promise.all([getExercise(id), listTopics()]);
  if (!exercise) return showExerciseError();
  renderExercise(
    exercise,
    topics.find((t) => t.id === exercise.topicId),
  );
}

void start();
