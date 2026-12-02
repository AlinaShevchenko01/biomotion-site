/**
 * Колоди флеш-карток. Сторінки отримують дані лише звідси.
 * Supabase: from('decks').select('*, cards(id)') і from('cards').select('*').eq('deck_id', id).order('position')
 */
import { fileUrl, select } from '@/db/client';
import {
  groupBy,
  newestFirst,
  toCatalogItem,
  withCover,
} from './catalog.mapper';
import type { Deck, DeckMeta } from './content.types';

const toMeta = (
  row: Parameters<typeof toCatalogItem>[0],
  cardIds: string[],
): DeckMeta => ({
  ...toCatalogItem(row),
  cardCount: cardIds.length,
  cardIds,
});

export async function listDecks(): Promise<DeckMeta[]> {
  const [decks, cards] = await Promise.all([select('decks'), select('cards')]);
  const byDeck = groupBy(cards, 'deck_id');
  const metas = await Promise.all(
    decks.map((d) =>
      withCover(
        toMeta(
          d,
          (byDeck.get(d.id) ?? []).map((c) => c.id),
        ),
        d,
      ),
    ),
  );
  return metas
    .filter((d) => d.cardCount > 0) // колоду без карток не показуємо
    .sort(newestFirst);
}

export async function getDeck(id: string): Promise<Deck | null> {
  const [[row], cards] = await Promise.all([
    select('decks', { id }),
    select('cards', { deck_id: id }),
  ]);
  if (!row || cards.length === 0) return null;

  const sorted = [...cards].sort((a, b) => a.position - b.position);
  return {
    ...toMeta(
      row,
      sorted.map((c) => c.id),
    ),
    cards: await Promise.all(
      sorted.map(async (c) => ({
        id: c.id,
        term: c.term,
        subtitle: c.subtitle,
        definition: c.definition,
        example: c.example,
        image: await fileUrl('card-images', c.image),
        imageAlt: c.image_alt,
        imageCredit: c.image_credit,
        imageSource: c.image_source,
      })),
    ),
  };
}
