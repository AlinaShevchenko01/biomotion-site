import { pageUrl } from '@/utils/url';
import { listAtlases } from '@/services/atlas.service';
import { progress } from '@/services/progress.service';
import { pluralUk } from '@/utils/plural-uk';
import { qs } from '@/utils/qs';

const taskUrl = (id: string) =>
  pageUrl(`/atlas-task/?id=${encodeURIComponent(id)}`);

/** «Мій прогрес» в атласі: скільки структур знайдено, скільки вправ пройдено і що варто повторити — з реальних даних */
export async function initAtlasStats(): Promise<void> {
  const box = qs('.mystats');
  if (!box) return;

  const [atlases, results] = await Promise.all([
    listAtlases(),
    progress.getAllAtlasResults(),
  ]);
  const total = atlases.reduce((s, a) => s + a.targetCount, 0);
  const done = atlases.filter((a) => results[a.id]);
  const found = done.reduce((s, a) => s + results[a.id].correct, 0);
  const missed = done.reduce(
    (s, a) => s + (results[a.id].total - results[a.id].correct),
    0,
  );

  qs('[data-stat-found]', box)!.textContent = String(found);
  qs('[data-stat-total]', box)!.textContent = `з ${total} структур`;
  qs('[data-stat-ring]', box)!.style.setProperty(
    '--p',
    String(total ? found / total : 0),
  );
  qs('[data-stat-done]', box)!.textContent =
    `${done.length} з ${atlases.length}`;
  qs('[data-stat-done-label]', box)!.textContent = pluralUk(atlases.length, [
    'вправа пройдена',
    'вправи пройдено',
    'вправ пройдено',
  ]);
  qs('[data-stat-missed]', box)!.textContent = String(missed);
  qs('[data-stat-missed-label]', box)!.textContent = pluralUk(missed, [
    'структура не знайдена',
    'структури не знайдено',
    'структур не знайдено',
  ]);

  // Куди вести далі: спершу нова вправа, потім та, де найбільше пропусків
  const next = atlases.find((a) => !results[a.id]);
  const worst = done
    .filter((a) => results[a.id].correct < results[a.id].total)
    .sort(
      (a, b) =>
        results[a.id].correct / results[a.id].total -
        results[b.id].correct / results[b.id].total,
    )[0];
  const link = qs<HTMLAnchorElement>('[data-stat-next]', box)!;
  if (next) {
    link.href = taskUrl(next.id);
    link.textContent = done.length
      ? `Нова вправа: ${next.title} →`
      : 'Почати першу вправу →';
  } else if (worst) {
    link.href = taskUrl(worst.id);
    link.textContent = `Повторити: ${worst.title} →`;
  } else {
    link.hidden = true;
  }
}
