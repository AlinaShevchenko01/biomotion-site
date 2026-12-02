import { initLayout } from '@/core/layout';
import { getDeck } from '@/services/deck.service';
import { progress } from '@/services/progress.service';
import { queryParam } from '@/utils/query-param';
import { initStudy, showDeckError } from './sections/study/study';

initLayout();

async function start(): Promise<void> {
  const [deck, reviews] = await Promise.all([
    getDeck(queryParam('id') ?? ''),
    progress.getCardReviews(),
  ]);
  if (!deck) return showDeckError();
  document.title = `${deck.title} — флеш-картки BioMotion`;
  initStudy(deck, reviews);
}

void start();
