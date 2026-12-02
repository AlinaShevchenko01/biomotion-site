import { initRelated } from '@/components/related/related';
import { initLayout } from '@/core/layout';
import { getMistakesQuiz, getQuiz } from '@/services/quiz.service';
import type { Quiz } from '@/services/content.types';
import { MISTAKES_QUIZ_ID, progress } from '@/services/progress.service';
import { pageId, queryParam, setItemTitle } from '@/utils/query-param';
import { pageUrl } from '@/utils/url';
import { pluralUk } from '@/utils/plural-uk';
import { qs, qsa } from '@/utils/qs';
import { runQuiz } from './sections/player/player';
import { showResult } from './sections/result/result';

initLayout();

/**
 * Режим проходження звичайного тесту (?mode=…):
 * all — усі питання; new — лише ті, на які ще не відповідали.
 * «Лише помилки» — це «Робота над помилками» для одного тесту: /quiz/?id=mistakes&quiz=<id>.
 * Без ?mode, якщо тест уже проходили, спершу показуємо вибір режиму.
 */
type Mode = 'all' | 'new';

const modeParam = (): Mode | null => {
  const m = queryParam('mode');
  return m === 'all' || m === 'new' ? m : null;
};

/** Адреса цієї ж сторінки тесту з іншим режимом (без режиму — знову вибір) */
const quizUrl = (mode?: Mode): string => {
  const u = new URL(location.href);
  if (mode) u.searchParams.set('mode', mode);
  else u.searchParams.delete('mode');
  return u.pathname + u.search;
};

const mistakesUrl = (quizId: string): string =>
  pageUrl(`/quiz/?id=${MISTAKES_QUIZ_ID}&quiz=${encodeURIComponent(quizId)}`);

/** Скільки питань тесту вже бачили, скільки з них з помилкою зараз і скільки ще нових */
async function quizCounts(quiz: Quiz) {
  const ids = new Set(quiz.questions.map((q) => q.id));
  const seen = (await progress.getQuestionStats()).filter(
    (s) => s.quizId === quiz.id && ids.has(s.questionId),
  );
  return {
    seenIds: new Set(seen.map((s) => s.questionId)),
    seen: seen.length,
    wrong: seen.filter((s) => s.last === 'wrong').length,
    fresh: quiz.questions.length - seen.length,
  };
}

interface Loaded {
  quiz: Quiz;
  quizOf: (questionId: string) => string;
  /** Пройдено лише частину тесту (режим «Лише нові») */
  partial: boolean;
}

/** Звичайний тест або «Робота над помилками» (/quiz/?id=mistakes, можна &quiz=<id тесту>) */
async function load(): Promise<Loaded | null> {
  const id = pageId();
  if (id !== MISTAKES_QUIZ_ID) {
    const quiz = await getQuiz(id);
    if (!quiz) return null;
    if (modeParam() === 'new') {
      const { seenIds } = await quizCounts(quiz);
      const fresh = quiz.questions.filter((q) => !seenIds.has(q.id));
      // нових немає або нових — увесь тест: проходимо звичайно
      if (fresh.length && fresh.length < quiz.questions.length)
        return {
          quiz: { ...quiz, questions: fresh, questionCount: fresh.length },
          quizOf: () => quiz.id,
          partial: true,
        };
    }
    return { quiz, quizOf: () => quiz.id, partial: false };
  }
  const only = queryParam('quiz');
  const open = (await progress.getOpenMistakes()).filter(
    (m) => !only || m.quizId === only,
  );
  const res = await getMistakesQuiz(open);
  return res && { quiz: res.quiz, quizOf: (q) => res.quizOf[q], partial: false };
}

const questionsWord = (n: number) =>
  `${n} ${pluralUk(n, ['питання', 'питання', 'питань'])}`;

/** Вибір режиму для тесту, який уже проходили. true — вибір показано, тест не запускаємо */
async function offerModes(quiz: Quiz): Promise<boolean> {
  const c = await quizCounts(quiz);
  if (!c.seen || (!c.wrong && !c.fresh)) return false;

  const box = qs('#quiz-mode')!;
  qsa('[data-quiz-title]').forEach((t) => (t.textContent = quiz.title));
  setItemTitle(`${quiz.title} — BioMotion`);

  const options: { href: string; title: string; note: string; count: number }[] = [
    {
      href: quizUrl('all'),
      title: 'Усі питання',
      note: 'Пройти тест повністю, як уперше.',
      count: quiz.questions.length,
    },
    {
      href: mistakesUrl(quiz.id),
      title: 'Лише помилки',
      note: 'Питання, де остання відповідь була неправильною.',
      count: c.wrong,
    },
    {
      href: quizUrl('new'),
      title: 'Лише нові',
      note: 'Питання, яких ви ще не бачили в цьому тесті.',
      count: c.fresh,
    },
  ];
  const list = qs('[data-mode-list]', box)!;
  list.innerHTML = '';
  options.forEach((o) => {
    const card = document.createElement(o.count ? 'a' : 'div');
    card.className = `mode-card${o.count ? '' : ' is-off'}`;
    if (card instanceof HTMLAnchorElement) card.href = o.href;
    else card.setAttribute('aria-disabled', 'true');
    card.innerHTML =
      '<b class="mode-card__title"></b><span class="mode-card__count"></span><span class="mode-card__note"></span>';
    card.querySelector('.mode-card__title')!.textContent = o.title;
    card.querySelector('.mode-card__count')!.textContent = o.count
      ? questionsWord(o.count)
      : 'немає';
    card.querySelector('.mode-card__note')!.textContent = o.note;
    list.append(card);
  });
  qs('[data-mode-summary]', box)!.textContent =
    `Ви вже відповідали на ${c.seen} з ${quiz.questions.length}. Що пройти зараз?`;

  qs('#player')!.hidden = true;
  box.hidden = false;
  return true;
}

async function start(): Promise<void> {
  const loaded = await load();
  const player = qs('#player')!;
  const result = qs('#result')!;

  if (!loaded) {
    player.hidden = true;
    qs('#quiz-error')!.hidden = false;
    if (pageId() === MISTAKES_QUIZ_ID) {
      qs('#quiz-error h1')!.textContent = 'Помилок немає 🎉';
      qs('#quiz-error p')!.textContent =
        'Усі питання, де ви помилялися, вже пройдено правильно. Нові помилки з’являться тут після тестів.';
    }
    return;
  }
  const { quiz, quizOf, partial } = loaded;
  const isMistakes = quiz.id === MISTAKES_QUIZ_ID;
  initRelated('quiz', isMistakes ? '' : quiz.id);

  if (!isMistakes && !modeParam() && (await offerModes(quiz))) return;

  runQuiz(quiz, async (answers) => {
    const results = quiz.questions.map((q, i) => ({
      questionId: q.id,
      quizId: quizOf(q.id),
      ok: answers[i] === q.correctIndex,
    }));
    const mistakes = results.filter((r) => !r.ok).map((r) => r.questionId);
    await progress.finishQuiz(
      {
        quizId: quiz.id,
        correct: results.length - mistakes.length,
        total: results.length,
        mistakes,
        finishedAt: new Date().toISOString(),
      },
      results,
      { partial },
    );
    const open = await progress.getOpenMistakes();
    player.hidden = true;
    // після «Лише нові» — назад до вибору режиму, інакше той самий режим ще раз
    const retry = partial
      ? () => location.assign(quizUrl())
      : () => location.reload();
    showResult(quiz, answers, retry, {
      openMistakes: open.length,
      retryLabel: isMistakes
        ? 'Пройти помилки, що лишилися'
        : partial
          ? 'Обрати режим'
          : undefined,
      quizMistakes: isMistakes
        ? undefined
        : {
            count: open.filter((m) => m.quizId === quiz.id).length,
            href: mistakesUrl(quiz.id),
          },
    });
  });
  result.hidden = true;
}

void start();
