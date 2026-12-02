/**
 * Інтерактивний атлас. Сторінки отримують дані лише звідси.
 * Supabase:
 *   from('atlases').select('*, atlas_targets(count)')
 *   from('atlas_targets').select('id, prompt, position').eq('atlas_id', id).order('position')  — без зон!
 *   rpc('check_atlas_answer', { target_id, x, y, tolerance })  — перевірка на сервері, повертає те саме, що checkAnswer
 *   rpc('reveal_atlas_answer', { target_id })  — правильне місце після «Пропустити»
 */
import { fileUrl, select } from '@/db/client';
import type { AtlasRow } from '@/db/schema';
import { hitsZones } from '@/features/hit-test/hit-test';
import {
  groupBy,
  newestFirst,
  toCatalogItem,
  withCover,
} from './catalog.mapper';
import type {
  Atlas,
  AtlasAnswer,
  AtlasMeta,
  AtlasReveal,
} from './content.types';

const toMeta = (row: AtlasRow, targetCount: number): AtlasMeta => ({
  ...toCatalogItem(row),
  targetCount,
});

export async function listAtlases(): Promise<AtlasMeta[]> {
  const [atlases, targets] = await Promise.all([
    select('atlases'),
    select('atlas_targets'),
  ]);
  const byAtlas = groupBy(targets, 'atlas_id');
  const metas = await Promise.all(
    atlases.map((a) => withCover(toMeta(a, byAtlas.get(a.id)?.length ?? 0), a)),
  );
  return metas
    .filter((a) => a.targetCount > 0) // атлас без завдань не показуємо
    .sort(newestFirst);
}

/** Атлас для проходження: картинка і завдання, але без зон правильних відповідей */
export async function getAtlas(id: string): Promise<Atlas | null> {
  const [[row], targets] = await Promise.all([
    select('atlases', { id }),
    select('atlas_targets', { atlas_id: id }),
  ]);
  if (!row || targets.length === 0) return null;
  return {
    ...toMeta(row, targets.length),
    image: (await fileUrl('atlas-images', row.image)) ?? '',
    imageAlt: row.image_alt,
    imageWidth: row.image_width,
    imageHeight: row.image_height,
    imageCredit: row.image_credit,
    imageSource: row.image_source,
    targets: [...targets]
      .sort((a, b) => a.position - b.position)
      .map((t) => ({ id: t.id, prompt: t.prompt })),
  };
}

/** Правильне місце і пояснення структури */
async function reveal(targetId: string): Promise<AtlasReveal | null> {
  const [target] = await select('atlas_targets', { id: targetId });
  if (!target) return null;
  return {
    name: target.name,
    explanation: target.explanation,
    zones: target.zones,
  };
}

/**
 * Перевіряє, чи влучив користувач у структуру.
 * x, y — відсотки від ширини й висоти картинки; tolerance — допуск у відсотках ширини.
 * Якщо не влучив — повертає лише { correct: false }, щоб не підказувати, де правильне місце.
 * Зараз рахується тут, після переходу на Supabase — серверною функцією check_atlas_answer.
 */
export async function checkAnswer(
  targetId: string,
  x: number,
  y: number,
  tolerance: number,
): Promise<AtlasAnswer | null> {
  const [target] = await select('atlas_targets', { id: targetId });
  if (!target) return null;
  const [atlas] = await select('atlases', { id: target.atlas_id });
  if (!atlas) return null;
  const hit = hitsZones(
    [x, y],
    target.zones,
    atlas.image_height / atlas.image_width,
    tolerance,
  );
  if (!hit) return { correct: false };
  const answer = await reveal(targetId);
  return answer && { correct: true, ...answer };
}

/** «Пропустити»: показати правильне місце без відповіді */
export const revealAnswer = (targetId: string) => reveal(targetId);
