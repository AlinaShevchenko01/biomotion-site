/**
 * Інтервальне повторення: коли картка має повернутися, залежно від оцінки.
 */
import type { CardRating, CardReview } from '@/services/progress.service';

const MINUTE = 60_000;
export const INTERVALS: Record<CardRating, number> = {
  1: 1 * MINUTE, // пропустити
  2: 10 * MINUTE, // сумніваюсь
  3: 3 * 24 * 60 * MINUTE, // знаю
};

export type CardState = 'new' | 'learning' | 'learned';

export const cardState = (review?: CardReview): CardState =>
  !review ? 'new' : review.rating === 3 ? 'learned' : 'learning';

/** Пора повторити: картку вже оцінювали, і її інтервал минув */
export const isDue = (
  review: CardReview | undefined,
  now = Date.now(),
): boolean =>
  !!review && Date.parse(review.reviewedAt) + INTERVALS[review.rating] <= now;

export interface DeckProgress {
  total: number;
  learned: number;
  learning: number;
  fresh: number;
  due: number;
}

export function deckProgress(
  cardIds: string[],
  reviews: Record<string, CardReview>,
): DeckProgress {
  const p: DeckProgress = {
    total: cardIds.length,
    learned: 0,
    learning: 0,
    fresh: 0,
    due: 0,
  };
  cardIds.forEach((id) => {
    const r = reviews[id];
    const state = cardState(r);
    if (state === 'new') p.fresh++;
    else p[state]++;
    if (isDue(r)) p.due++;
  });
  return p;
}

/** Порядок навчання: спершу ті, що пора повторити, далі нові, потім решта (найдавніші першими) */
export function studyOrder<T extends { id: string }>(
  cards: T[],
  reviews: Record<string, CardReview>,
): T[] {
  const rank = (c: T) => (isDue(reviews[c.id]) ? 0 : reviews[c.id] ? 2 : 1);
  const time = (c: T) =>
    reviews[c.id] ? Date.parse(reviews[c.id].reviewedAt) : 0;
  return [...cards].sort((a, b) => rank(a) - rank(b) || time(a) - time(b));
}

/** Скільки днів поспіль були повторення (сьогодні або вчора — серія ще не перервана) */
export function streakDays(days: string[], today = new Date()): number {
  const set = new Set(days);
  const d = new Date(today);
  const key = () => d.toLocaleDateString('sv');
  if (!set.has(key())) d.setDate(d.getDate() - 1);
  let n = 0;
  while (set.has(key())) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}
