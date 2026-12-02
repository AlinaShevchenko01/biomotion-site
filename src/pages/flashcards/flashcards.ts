import { initLayout } from '@/core/layout';
import { listDecks } from '@/services/deck.service';
import { progress } from '@/services/progress.service';
import { initDeckCatalog } from './sections/catalog/catalog';
import { initTodayStats } from './sections/intro/intro';

initLayout();

async function start(): Promise<void> {
  const [decks, reviews, days] = await Promise.all([
    listDecks(),
    progress.getCardReviews(),
    progress.getReviewDays(),
  ]);
  initTodayStats(decks, reviews, days);
  void initDeckCatalog(decks, reviews);
}

void start();
