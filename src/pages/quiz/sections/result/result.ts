import { pageUrl } from '@/utils/url';
import { nextStepsBox, renderNextSteps } from '@/components/related/related';
import type { Quiz } from '@/services/content.types';
import type { Answers } from '../player/player';
import { qs } from '@/utils/qs';
import { escapeHtml } from '@/utils/escape-html';
import {
  getTermLang,
  termOptionHtml,
  termTextHtml,
} from '@/features/term-lang/term-lang';

function verdict(percent: number): { title: string; text: string } {
  if (percent === 100)
    return {
      title: 'Ідеально! 🎉',
      text: 'Жодної помилки. Можна переходити до наступної теми.',
    };
  if (percent >= 80)
    return {
      title: 'Чудовий результат!',
      text: 'Ви добре знаєте тему. Перегляньте пояснення до помилок нижче.',
    };
  if (percent >= 50)
    return {
      title: 'Непогано!',
      text: 'Основу ви знаєте. Повторіть питання з помилками і пройдіть тест ще раз.',
    };
  return {
    title: 'Є над чим попрацювати',
    text: 'Прочитайте пояснення нижче і спробуйте ще раз — з другої спроби завжди краще.',
  };
}

/** Показує результат і список помилок з правильними відповідями та поясненнями. */
export function showResult(
  quiz: Quiz,
  answers: Answers,
  onRetry: () => void,
  opts: {
    /** Скільки питань зараз чекає в «Роботі над помилками» (по всіх тестах) */
    openMistakes?: number;
    retryLabel?: string;
    /** Відкриті помилки саме цього тесту — для кнопки «Повторити помилки (N)» */
    quizMistakes?: { count: number; href: string };
  } = {},
): void {
  const root = qs('#result')!;
  const total = quiz.questions.length;
  const correct = quiz.questions.filter(
    (q, i) => answers[i] === q.correctIndex,
  ).length;
  const percent = Math.round((correct / total) * 100);
  const v = verdict(percent);

  qs('[data-r-quiz]', root)!.textContent = quiz.title;
  qs('[data-r-title]', root)!.textContent = v.title;
  qs('[data-r-text]', root)!.textContent = v.text;
  qs('[data-r-percent]', root)!.textContent = `${percent}%`;
  qs('[data-r-count]', root)!.textContent = `${correct} з ${total}`;
  qs('[data-r-ring]', root)!.style.setProperty('--p', String(correct / total));

  const list = qs('[data-r-mistakes]', root)!;
  const lang = getTermLang();
  const option = (q: Quiz['questions'][number], i: number | undefined) =>
    i === undefined || q.options[i] === undefined
      ? '—'
      : termOptionHtml(q.options[i], q.optionTerms[i], quiz.terms, lang);
  const mistakes = quiz.questions
    .map((q, i) => ({ q, chosen: answers[i] }))
    .filter(({ q, chosen }) => chosen !== q.correctIndex);

  list.innerHTML = mistakes.length
    ? mistakes
        .map(
          ({ q, chosen }) => `
      <li class="mistake${q.image ? '' : ' no-media'}">
        ${q.image ? `<img src="${q.image}" alt="" loading="lazy" decoding="async" />` : ''}
        <div>
          <h3>${termTextHtml(q.text, quiz.terms, lang)}</h3>
          <div class="mistake__yours">✕ Ваша відповідь: ${option(q, chosen)}</div>
          <div class="mistake__right">✓ Правильно: ${option(q, q.correctIndex)}</div>
          <p>${escapeHtml(q.explanation)}</p>
        </div>
      </li>`,
        )
        .join('')
    : '<li class="result-perfect">Помилок немає — тут порожньо 🙂</li>';

  // слабкий результат — що саме перечитати; гарний — наступний крок
  void renderNextSteps(nextStepsBox(qs('.result-head', root)!), {
    kind: 'quiz',
    id: quiz.id === 'mistakes' ? '' : quiz.id,
    score: correct / total,
    wrong: { questions: mistakes.map(({ q }) => q.id) },
  });

  const toArticle = qs<HTMLAnchorElement>('[data-r-article]', root)!;
  if (quiz.articleId) {
    toArticle.href = pageUrl(`/article/${encodeURIComponent(quiz.articleId)}/`);
    toArticle.hidden = false;
  }

  const toGuide = qs<HTMLAnchorElement>('[data-r-guide]', root)!;
  if (quiz.guideId) {
    toGuide.href = pageUrl(`/guide-topic/${encodeURIComponent(quiz.guideId)}/`);
    toGuide.hidden = false;
  }

  const toMistakes = qs<HTMLAnchorElement>('[data-r-to-mistakes]', root)!;
  const open = opts.openMistakes ?? 0;
  toMistakes.hidden = open === 0;
  toMistakes.textContent = `Робота над помилками (${open})`;
  if (open === 0 && quiz.id === 'mistakes') {
    qs('[data-r-retry]', root)!.hidden = true;
  }

  const toQuizMistakes = qs<HTMLAnchorElement>('[data-r-quiz-mistakes]', root)!;
  const own = opts.quizMistakes;
  toQuizMistakes.hidden = !own?.count;
  if (own?.count) {
    toQuizMistakes.href = own.href;
    toQuizMistakes.textContent = `Повторити помилки (${own.count})`;
    // помилки всього цього тесту вже на кнопці вище — загальна лишається, лише якщо є інші
    toMistakes.hidden = open <= own.count;
  }

  const retry = qs<HTMLButtonElement>('[data-r-retry]', root)!;
  if (opts.retryLabel) retry.textContent = opts.retryLabel;
  retry.onclick = onRetry;
  root.hidden = false;
  root.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
