import { initRelated } from '@/components/related/related';
import { initLayout } from '@/core/layout';
import { getMistakesQuiz, getQuiz } from '@/services/quiz.service';
import type { Quiz } from '@/services/content.types';
import { MISTAKES_QUIZ_ID, progress } from '@/services/progress.service';
import { pageId, queryParam } from '@/utils/query-param';
import { qs } from '@/utils/qs';
import { runQuiz } from './sections/player/player';
import { showResult } from './sections/result/result';

initLayout();

/** Звичайний тест або «Робота над помилками» (/quiz/?id=mistakes, можна &quiz=<id тесту>) */
async function load(): Promise<{
  quiz: Quiz;
  quizOf: (questionId: string) => string;
} | null> {
  const id = pageId();
  if (id !== MISTAKES_QUIZ_ID) {
    const quiz = await getQuiz(id);
    return quiz && { quiz, quizOf: () => quiz.id };
  }
  const only = queryParam('quiz');
  const open = (await progress.getOpenMistakes()).filter(
    (m) => !only || m.quizId === only,
  );
  const res = await getMistakesQuiz(open);
  return res && { quiz: res.quiz, quizOf: (q) => res.quizOf[q] };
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
  const { quiz, quizOf } = loaded;
  const isMistakes = quiz.id === MISTAKES_QUIZ_ID;
  initRelated('quiz', isMistakes ? '' : quiz.id);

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
    );
    player.hidden = true;
    showResult(quiz, answers, () => location.reload(), {
      openMistakes: (await progress.getOpenMistakes()).length,
      retryLabel: isMistakes ? 'Пройти помилки, що лишилися' : undefined,
    });
  });
  result.hidden = true;
}

void start();
