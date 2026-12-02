import { listQuizzes } from '@/services/quiz.service';
import { progress } from '@/services/progress.service';
import { pluralUk } from '@/utils/plural-uk';
import { qs } from '@/utils/qs';

/** «Мій прогрес»: скільки тестів пройдено, середній результат і відкриті помилки — з реальних даних. */
export async function initMyStats(): Promise<void> {
  const box = qs('.mystats');
  if (!box) return;

  const [quizzes, results, open] = await Promise.all([
    listQuizzes(),
    progress.getAllQuizResults(),
    progress.getOpenMistakes(),
  ]);
  const done = quizzes.map((q) => results[q.id]).filter(Boolean);
  const avg = done.length
    ? Math.round(
        done.reduce((s, r) => s + (r!.correct / r!.total) * 100, 0) /
          done.length,
      )
    : null;
  // питання, де остання відповідь — помилка (правильна відповідь у «Роботі над помилками» їх прибирає)
  const mistakes = open.length;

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
