import {
  deckProgress,
  studyOrder,
} from '@/features/spaced-repetition/spaced-repetition';
import type { Deck } from '@/services/content.types';
import {
  progress,
  type CardRating,
  type CardReview,
} from '@/services/progress.service';
import { escapeHtml } from '@/utils/escape-html';
import { pluralUk } from '@/utils/plural-uk';
import { qs } from '@/utils/qs';
import { nextStepsBox, renderNextSteps } from '@/components/related/related';

/**
 * Картки колоди: клік або пробіл — перевернути, 1/2/3 — оцінити і перейти далі.
 * Оцінити можна одразу, не перевертаючи картку.
 * Спершу йдуть картки, які пора повторити, потім нові, потім решта.
 * Після останньої картки — підсумок: можна повторити лише пропущені й «сумніваюсь».
 */
export function initStudy(
  deck: Deck,
  reviews: Record<string, CardReview>,
): void {
  const section = qs('#study')!;
  const card = qs<HTMLButtonElement>('#fcard', section)!;
  const rate = qs('.rate', section)!;
  const $ = (id: string) => qs(`#${id}`, section)!;
  const images = [$('fc-img'), $('fc-img-back')] as HTMLImageElement[];

  const stage = $('study-stage');
  const done = $('study-done');
  const all = studyOrder(deck.cards, reviews);
  let cards = all;
  let index = 0;
  // оцінки за поточне проходження
  let answers = new Map<string, CardRating>();

  section
    .querySelectorAll('[data-deck-title]')
    .forEach((el) => (el.textContent = deck.title));

  // скільки карток колоди ще чекають сьогодні: нові і ті, що пора повторити
  const updateLeft = () => {
    const p = deckProgress(deck.cardIds, reviews);
    const left = p.due + p.fresh;
    $('study-left').textContent = left
      ? `${left} ${pluralUk(left, ['лишилась', 'лишилось', 'лишилось'])} на сьогодні`
      : 'на сьогодні все ✓';
  };

  const render = () => {
    const c = cards[index];
    images.forEach((img) => {
      img.parentElement!.hidden = !c.image;
      if (c.image) img.src = c.image;
      img.alt = c.imageAlt ?? c.term;
    });
    $('fc-credit').innerHTML = c.imageCredit
      ? `Ілюстрація: ${c.imageSource ? `<a href="${escapeHtml(c.imageSource)}" target="_blank" rel="noopener">${escapeHtml(c.imageCredit)}</a>` : escapeHtml(c.imageCredit)}`
      : '';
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

    updateLeft();

    // наступну картинку вантажимо заздалегідь, щоб не було паузи при перегортанні
    const next = cards[index + 1]?.image;
    if (next) new Image().src = next;
  };

  const isFlipped = () => card.classList.contains('flipped');

  const flip = () => card.classList.toggle('flipped');

  const isDone = () => !done.hidden;
  let busy = false;

  const showResult = () => {
    const count = (r: CardRating) =>
      [...answers.values()].filter((v) => v === r).length;
    const ok = count(3);
    const hard = count(2);
    const no = count(1);
    $('sd-ok').textContent = String(ok);
    $('sd-hard').textContent = String(hard);
    $('sd-no').textContent = String(no);
    $('sd-title').textContent =
      ok === cards.length
        ? 'Усі картки знаєте ✓'
        : `Знаєте ${ok} з ${cards.length} ${pluralUk(cards.length, ['картки', 'карток', 'карток'])}`;
    $('sd-retry').hidden = ok === cards.length;
    $('study-pos').textContent = `Пройдено ${cards.length} з ${cards.length}`;
    $('study-bar').style.setProperty('--v', '100%');
    // render() рахував до оцінки останньої картки — оновлюємо після неї
    updateLeft();
    stage.hidden = true;
    done.hidden = false;
    // мало «знаю» — що перечитати про ці структури; багато — наступний крок
    void renderNextSteps(nextStepsBox($('study-done').lastElementChild!), {
      kind: 'deck',
      id: deck.id,
      score: (ok + hard / 2) / cards.length,
      wrong: {
        cards: [...answers].filter(([, r]) => r < 3).map(([id]) => id),
      },
    });
    if (section.getBoundingClientRect().top < 0)
      section.scrollIntoView({ behavior: 'smooth', block: 'start' });
    $('sd-retry').hidden ? $('sd-again').focus() : $('sd-retry').focus();
  };

  const start = (list: typeof all) => {
    cards = list;
    index = 0;
    answers = new Map();
    card.classList.remove('flipped');
    done.hidden = true;
    stage.hidden = false;
    render();
    card.focus();
  };

  const next = (rating: CardRating) => {
    if (busy || isDone()) return;
    const id = cards[index].id;
    answers.set(id, rating);
    reviews[id] = { rating, reviewedAt: new Date().toISOString() };
    void progress.saveCardRating(id, rating);
    // міняємо вміст, коли картка вже повернулась лицем
    const delay = isFlipped() ? 280 : 0;
    card.classList.remove('flipped');
    busy = true;
    window.setTimeout(() => {
      busy = false;
      index += 1;
      if (index >= cards.length) showResult();
      else render();
    }, delay);
  };

  $('sd-retry').addEventListener('click', () =>
    start(cards.filter((c) => answers.get(c.id) !== 3)),
  );
  $('sd-again').addEventListener('click', () => start(all));

  card.addEventListener('click', flip);
  rate
    .querySelectorAll<HTMLButtonElement>('[data-rate]')
    .forEach((b) =>
      b.addEventListener('click', () =>
        next(Number(b.dataset.rate) as CardRating),
      ),
    );

  document.addEventListener('keydown', (e) => {
    const target = e.target as HTMLElement;
    if (target.closest('input, textarea, dialog[open]')) return;
    if (isDone()) return;
    if (e.code === 'Space' && target !== card) {
      e.preventDefault();
      flip();
    }
    if (['1', '2', '3'].includes(e.key)) next(Number(e.key) as CardRating);
  });

  render();
  section.removeAttribute('aria-busy');
}

/** Колоди з такою адресою немає */
export function showDeckError(): void {
  qs('#study')!.hidden = true;
  qs('#deck-error')!.hidden = false;
}
