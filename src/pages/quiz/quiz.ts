import { initLayout } from '@/core/layout';
import { getQuiz } from '@/services/quiz.service';
import { progress } from '@/services/progress.service';
import { queryParam } from '@/utils/query-param';
import { qs } from '@/utils/qs';
import { runQuiz } from './sections/player/player';
import { showResult } from './sections/result/result';

initLayout();

async function start(): Promise<void> {
  const quiz = await getQuiz(queryParam('id') ?? '');
  const player = qs('#player')!;
  const result = qs('#result')!;

  if (!quiz) {
    player.hidden = true;
    qs('#quiz-error')!.hidden = false;
    return;
  }

  runQuiz(quiz, (answers) => {
    const mistakes = quiz.questions
      .filter((q, i) => answers[i] !== q.correctIndex)
      .map((q) => q.id);
    void progress.saveQuizResult({
      quizId: quiz.id,
      correct: quiz.questions.length - mistakes.length,
      total: quiz.questions.length,
      mistakes,
      finishedAt: new Date().toISOString(),
    });
    player.hidden = true;
    showResult(quiz, answers, () => location.reload());
  });
  result.hidden = true;
}

void start();
