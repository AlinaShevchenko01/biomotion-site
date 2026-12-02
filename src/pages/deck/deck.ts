import { initRelated } from '@/components/related/related';
import { initLayout } from '@/core/layout';
import { getDeck } from '@/services/deck.service';
import { progress } from '@/services/progress.service';
import { pageId, setItemTitle } from '@/utils/query-param';
import { initStudy, showDeckError } from './sections/study/study';

initLayout();

async function start(): Promise<void> {
  const [deck, reviews] = await Promise.all([
    getDeck(pageId()),
    progress.getCardReviews(),
  ]);
  if (!deck) return showDeckError();
  setItemTitle(`${deck.title} — флеш-картки BioMotion`);
  initStudy(deck, reviews);
  initRelated('deck', deck.id);
}

void start();
