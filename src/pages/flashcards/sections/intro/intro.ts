import {
  deckProgress,
  streakDays,
} from '@/features/spaced-repetition/spaced-repetition';
import { deckUrl } from '@/components/topic-card/deck-card';
import type { DeckMeta } from '@/services/content.types';
import type { CardReview } from '@/services/progress.service';
import { pluralUk } from '@/utils/plural-uk';
import { qs } from '@/utils/qs';

/** «Сьогодні»: скільки карток чекає, скільки вивчено і серія днів — з реальних даних. */
export function initTodayStats(
  decks: DeckMeta[],
  reviews: Record<string, CardReview>,
  days: string[],
): void {
  const box = qs('.mystats');
  if (!box) return;

  const today = new Date().toLocaleDateString('sv');
  const totals = decks
    .map((d) => deckProgress(d.cardIds, reviews))
    .reduce(
      (s, p) => ({
        learned: s.learned + p.learned,
        learning: s.learning + p.learning,
        queue: s.queue + p.due + p.fresh,
      }),
      { learned: 0, learning: 0, queue: 0 },
    );
  const doneToday = Object.values(reviews).filter(
    (r) => new Date(r.reviewedAt).toLocaleDateString('sv') === today,
  ).length;
  const streak = streakDays(days);
  const set = (attr: string, text: string) =>
    (qs(`[data-stat-${attr}]`, box)!.textContent = text);

  set('queue', String(totals.queue));
  set('queue-label', totals.queue ? 'на сьогодні' : 'усе на сьогодні');
  qs('[data-stat-ring]', box)!.style.setProperty(
    '--p',
    String(
      doneToday + totals.queue ? doneToday / (doneToday + totals.queue) : 1,
    ),
  );
  set('learned', String(totals.learned));
  set(
    'learned-label',
    `${pluralUk(totals.learned, ['картку', 'картки', 'карток'])} вивчено`,
  );
  set('learning', String(totals.learning));
  set('streak', streak ? `🔥 ${streak}` : '0');
  set('streak-label', `${pluralUk(streak, ['день', 'дні', 'днів'])} поспіль`);
  set('cta', totals.queue ? 'Почати повторення →' : 'Гортати картки →');

  // кнопка веде в колоду, де сьогодні найбільше карток; якщо всюди порожньо — у найновішу
  const queueOf = (d: DeckMeta) => {
    const p = deckProgress(d.cardIds, reviews);
    return p.due + p.fresh;
  };
  const target = [...decks].sort((a, b) => queueOf(b) - queueOf(a))[0];
  const cta = qs<HTMLAnchorElement>('[data-stat-cta]', box)!;
  cta.hidden = !target;
  if (target) cta.href = deckUrl(target.id);
}
