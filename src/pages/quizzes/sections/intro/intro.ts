import { listQuizzes } from '@/services/quiz.service';
import { progress } from '@/services/progress.service';
import { pluralUk } from '@/utils/plural-uk';
import { qs } from '@/utils/qs';

/** «Мій прогрес»: скільки тестів пройдено, середній результат і кількість помилок — з реальних даних. */
export async function initMyStats(): Promise<void> {
  const box = qs('.mystats');
  if (!box) return;

  const [quizzes, results] = await Promise.all([
    listQuizzes(),
    progress.getAllQuizResults(),
  ]);
  const done = quizzes.map((q) => results[q.id]).filter(Boolean);
  const avg = done.length
    ? Math.round(
        done.reduce((s, r) => s + (r!.correct / r!.total) * 100, 0) /
          done.length,
      )
    : null;
  const mistakes = done.reduce((s, r) => s + r!.mistakes.length, 0);

  qs('[data-stat-done]', box)!.textContent = String(done.length);
  qs('[data-stat-total]', box)!.textContent = `з ${quizzes.length}`;
  qs('[data-stat-ring]', box)!.style.setProperty(
    '--p',
    String(quizzes.length ? done.length / quizzes.length : 0),
  );
  qs('[data-stat-avg]', box)!.textContent = avg === null ? '—' : `${avg}%`;
  qs('[data-stat-mistakes]', box)!.textContent = String(mistakes);
  qs('[data-stat-mistakes-label]', box)!.textContent = pluralUk(mistakes, [
    'питання з помилкою',
    'питання з помилками',
    'питань з помилками',
  ]);
}
