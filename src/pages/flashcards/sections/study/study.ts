import { bodyIcon } from '@/components/body-icon/body-icon';
import {
  deckProgress,
  studyOrder,
} from '@/features/spaced-repetition/spaced-repetition';
import { getDeck } from '@/services/deck.service';
import {
  progress,
  type CardRating,
  type CardReview,
} from '@/services/progress.service';
import { escapeHtml } from '@/utils/escape-html';
import { pluralUk } from '@/utils/plural-uk';
import { qs } from '@/utils/qs';

/**
 * Картки обраної колоди: клік або пробіл — перевернути, 1/2/3 — оцінити і перейти далі.
 * Спершу йдуть картки, які пора повторити, потім нові, потім решта.
 */
export async function initStudy(
  deckId: string,
  reviews: Record<string, CardReview>,
  onRated?: () => void,
): Promise<void> {
  const section = qs('#study');
  const card = qs<HTMLButtonElement>('#fcard');
  const rate = qs('.rate');
  const deck = await getDeck(deckId);
  if (!section || !card || !rate || !deck) {
    section?.setAttribute('hidden', '');
    return;
  }

  const cards = studyOrder(deck.cards, reviews);
  const $ = (id: string) => qs(`#${id}`, section)!;
  let index = 0;

  qs('[data-study-title]', section)!.textContent = deck.title;

  const render = () => {
    const c = cards[index];
    $('fc-ic').innerHTML = c.image
      ? `<img src="${c.image}" alt="${escapeHtml(c.imageAlt ?? c.term)}">`
      : bodyIcon(deck.icon);
    $('fc-term').textContent = c.term;
    $('fc-sub').textContent = c.subtitle ?? '';
    $('fc-def').textContent = c.definition;
    $('fc-ex').innerHTML = c.example
      ? `<b>У вправі:</b> ${escapeHtml(c.example)}`
      : '';
    $('fc-ex').hidden = !c.example;
    $('study-pos').textContent = `Картка ${index + 1} з ${cards.length}`;
    $('study-bar').style.setProperty(
      '--v',
      `${((index + 1) / cards.length) * 100}%`,
    );

    const p = deckProgress(deck.cardIds, reviews);
    const left = p.due + p.fresh;
    $('study-left').textContent = left
      ? `${left} ${pluralUk(left, ['лишилась', 'лишилось', 'лишилось'])} на сьогодні`
      : 'на сьогодні все ✓';
  };

  const isFlipped = () => card.classList.contains('flipped');

  const flip = () => {
    card.classList.toggle('flipped');
    rate.classList.toggle('locked', !isFlipped());
  };

  const next = (rating: CardRating) => {
    const id = cards[index].id;
    reviews[id] = { rating, reviewedAt: new Date().toISOString() };
    void progress.saveCardRating(id, rating).then(onRated);
    card.classList.remove('flipped');
    rate.classList.add('locked');
    // міняємо текст, коли картка вже повернулась лицем
    window.setTimeout(() => {
      index = (index + 1) % cards.length;
      render();
    }, 280);
  };

  rate.classList.add('locked');
  card.addEventListener('click', flip);
  rate
    .querySelectorAll<HTMLButtonElement>('[data-rate]')
    .forEach((b) =>
      b.addEventListener(
        'click',
        () => isFlipped() && next(Number(b.dataset.rate) as CardRating),
      ),
    );

  document.addEventListener('keydown', (e) => {
    const target = e.target as HTMLElement;
    if (target.closest('input, textarea, dialog[open]')) return;
    if (e.code === 'Space' && target !== card) {
      e.preventDefault();
      flip();
    }
    if (['1', '2', '3'].includes(e.key) && isFlipped())
      next(Number(e.key) as CardRating);
  });

  render();
}
