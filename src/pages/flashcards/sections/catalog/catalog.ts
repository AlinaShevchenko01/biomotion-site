import { initCatalog } from '@/features/catalog/catalog';
import { renderDeckCard } from '@/components/topic-card/deck-card';
import { deckProgress } from '@/features/spaced-repetition/spaced-repetition';
import type { DeckMeta } from '@/services/content.types';
import type { CardReview } from '@/services/progress.service';
import { listTopics } from '@/services/topic.service';
import { qs } from '@/utils/qs';

/** Каталог колод: усі колоди з бази, нові першими, з прогресом вивчення. */
export async function initDeckCatalog(
  decks: DeckMeta[],
  reviews: Record<string, CardReview>,
): Promise<void> {
  const root = qs('#catalog');
  if (!root) return;
  initCatalog({
    root,
    items: decks,
    topics: await listTopics(),
    renderCard: (deck) =>
      renderDeckCard(deck, deckProgress(deck.cardIds, reviews)),
    noun: ['колода', 'колоди', 'колод'],
    search: qs<HTMLInputElement>('#qsearch'),
  });
}
