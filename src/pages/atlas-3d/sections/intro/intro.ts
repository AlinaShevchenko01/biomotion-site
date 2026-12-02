import { model3dUrl } from '@/components/topic-card/model3d-card';
import { listModels3d } from '@/services/anatomy3d.service';
import { progress } from '@/services/progress.service';
import { pluralUk } from '@/utils/plural-uk';
import { qs } from '@/utils/qs';

/**
 * «Мій прогрес» у 3D-моделях — з реальної статистики «Знайди м'яз»:
 * скільки різних структур востаннє знайдено з першої спроби, скільки моделей пройдено і що повторити.
 */
export async function initModelsStats(): Promise<void> {
  const box = qs('.mystats');
  if (!box) return;

  const [models, results, stats] = await Promise.all([
    listModels3d(),
    progress.getAllModel3dResults(),
    progress.getFind3dStats(),
  ]);
  // одна структура може бути і в ділянці, і в «Усе тіло» — рахуємо за останньою відповіддю
  const latest = new Map<string, (typeof stats)[number]>();
  stats.forEach((s) => {
    const prev = latest.get(s.structureId);
    if (!prev || prev.updatedAt < s.updatedAt) latest.set(s.structureId, s);
  });
  const total = models
    .filter((m) => m.id !== 'whole-body')
    .reduce((s, m) => s + m.taskCount, 0);
  const found = [...latest.values()].filter((s) => s.last === 'ok').length;
  const missed = [...latest.values()].filter((s) => s.last !== 'ok').length;
  const done = models.filter((m) => results[m.id]);

  qs('[data-stat-found]', box)!.textContent = String(found);
  qs('[data-stat-total]', box)!.textContent = `з ${total} структур`;
  qs('[data-stat-ring]', box)!.style.setProperty(
    '--p',
    String(total ? Math.min(1, found / total) : 0),
  );
  qs('[data-stat-done]', box)!.textContent =
    `${done.length} з ${models.length}`;
  qs('[data-stat-done-label]', box)!.textContent = pluralUk(models.length, [
    'модель пройдена',
    'моделі пройдено',
    'моделей пройдено',
  ]);
  qs('[data-stat-missed]', box)!.textContent = String(missed);
  qs('[data-stat-missed-label]', box)!.textContent = pluralUk(missed, [
    'структура ще не дається',
    'структури ще не даються',
    'структур ще не даються',
  ]);

  const next = models.find((m) => !results[m.id]);
  const worst = done
    .filter((m) => results[m.id].firstTry < results[m.id].total)
    .sort(
      (a, b) =>
        results[a.id].firstTry / results[a.id].total -
        results[b.id].firstTry / results[b.id].total,
    )[0];
  const link = qs<HTMLAnchorElement>('[data-stat-next]', box)!;
  const find = (id: string) => `${model3dUrl(id)}&mode=find`;
  if (next) {
    link.href = find(next.id);
    link.textContent = done.length
      ? `Нова модель: ${next.title} →`
      : 'Почати першу модель →';
  } else if (worst) {
    link.href = find(worst.id);
    link.textContent = `Повторити: ${worst.title} →`;
  } else {
    link.hidden = true;
  }
}
