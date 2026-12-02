import type { Quiz } from '@/services/content.types';
import { qs, qsa } from '@/utils/qs';
import { pluralUk } from '@/utils/plural-uk';
import { preloadImage } from '@/utils/preload-image';
import { setItemTitle } from '@/utils/query-param';

/** Відповідь користувача: номер обраного варіанта для кожного питання */
export type Answers = number[];

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

/**
 * Показує питання по одному. Після відповіді — підсвітка і пояснення,
 * кнопка «Далі». Коли питання закінчились, викликає onFinish з відповідями.
 */
export function runQuiz(
  quiz: Quiz,
  onFinish: (answers: Answers) => void,
): void {
  const root = qs('#player')!;
  const el = {
    pos: qs('[data-q-pos]', root)!,
    score: qs('[data-q-score]', root)!,
    dots: qs('[data-q-dots]', root)!,
    bar: qs('[data-q-bar]', root)!,
    box: qs('.qbox', root)!,
    media: qs('[data-q-media]', root)!,
    image: qs<HTMLImageElement>('[data-q-image]', root)!,
    credit: qs('[data-q-credit]', root)!,
    num: qs('[data-q-num]', root)!,
    text: qs('[data-q-text]', root)!,
    options: qs('[data-q-options]', root)!,
    feedback: qs('[data-q-feedback]', root)!,
    verdict: qs('[data-q-verdict]', root)!,
    explain: qs('[data-q-explain]', root)!,
    next: qs<HTMLButtonElement>('[data-q-next]', root)!,
  };

  const total = quiz.questions.length;
  const answers: Answers = [];
  let index = 0;
  let correct = 0;

  qsa('[data-quiz-title]').forEach((t) => (t.textContent = quiz.title));
  setItemTitle(`${quiz.title} — BioMotion`);
  el.dots.innerHTML = quiz.questions.map(() => '<li></li>').join('');
  const dots = qsa('li', el.dots);

  const render = () => {
    const q = quiz.questions[index];
    el.pos.textContent = `Питання ${index + 1} з ${total}`;
    el.score.textContent = `${correct} ${pluralUk(correct, ['правильна', 'правильні', 'правильних'])}`;
    el.bar.style.setProperty('--v', `${(index / total) * 100}%`);
    dots.forEach((d, i) => d.classList.toggle('is-current', i === index));

    el.num.textContent = `Питання ${index + 1}`;
    el.text.textContent = q.text;

    el.box.classList.toggle('no-media', !q.image);
    el.media.hidden = !q.image;
    if (q.image) {
      el.image.src = q.image;
      el.image.alt = q.imageAlt ?? '';
      el.credit.textContent = q.imageCredit ?? '';
      el.credit.hidden = !q.imageCredit;
    }
    preloadImage(quiz.questions[index + 1]?.image);

    el.options.innerHTML = '';
    q.options.forEach((text, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'answer';
      b.dataset.index = String(i);
      b.innerHTML = `<span class="answer__key">${LETTERS[i]}</span><span></span><span class="answer__mark"></span>`;
      b.children[1].textContent = text;
      b.addEventListener('click', () => answer(i));
      el.options.append(b);
    });

    el.feedback.hidden = true;
    el.next.disabled = true;
    el.next.textContent = index === total - 1 ? 'Результат →' : 'Далі →';
  };

  const answer = (choice: number) => {
    if (answers[index] !== undefined) return;
    const q = quiz.questions[index];
    const ok = choice === q.correctIndex;
    answers[index] = choice;
    if (ok) correct++;

    qsa<HTMLButtonElement>('.answer', el.options).forEach((b, i) => {
      b.disabled = true;
      if (i === q.correctIndex) {
        b.classList.add('is-ok');
        b.querySelector('.answer__mark')!.textContent = '✓';
      } else if (i === choice) {
        b.classList.add('is-err');
        b.querySelector('.answer__mark')!.textContent = '✕';
      } else {
        b.classList.add('is-dim');
      }
    });

    dots[index].classList.add(ok ? 'is-ok' : 'is-err');
    el.score.textContent = `${correct} ${pluralUk(correct, ['правильна', 'правильні', 'правильних'])}`;
    el.feedback.className = `qbox-feedback ${ok ? 'is-ok' : 'is-err'}`;
    el.verdict.textContent = ok
      ? '✓ Правильно!'
      : `Правильна відповідь: ${q.options[q.correctIndex]}`;
    el.explain.textContent = q.explanation;
    el.feedback.hidden = false;
    el.next.disabled = false;
    el.next.focus({ preventScroll: true });
  };

  const next = () => {
    if (answers[index] === undefined) return;
    if (index < total - 1) {
      index++;
      render();
      root.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      el.bar.style.setProperty('--v', '100%');
      onFinish(answers);
    }
  };

  el.next.addEventListener('click', next);

  const onKey = (e: KeyboardEvent) => {
    if (
      root.hidden ||
      (e.target as Element).closest('input, textarea, dialog[open]')
    )
      return;
    const n = Number(e.key);
    if (n >= 1 && n <= quiz.questions[index].options.length) answer(n - 1);
    if (
      e.key === 'Enter' &&
      !el.next.disabled &&
      document.activeElement !== el.next
    )
      next();
  };
  document.addEventListener('keydown', onKey);

  render();
}
