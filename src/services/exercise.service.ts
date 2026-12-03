/**
 * Вправи (розділ «Вправи»). Сторінки отримують дані лише звідси.
 * Supabase: from('exercises').select('*'), from('exercise_muscles').select('*').eq('exercise_id', id).order('position'),
 * from('exercise_sources').select('*').eq('exercise_id', id).order('position')
 */
import type { ExerciseMuscleRow, ExerciseRow } from '@/db/schema';
import { fileUrl, select } from '@/db/client';
import { pageUrl } from '@/utils/url';
import { groupBy, newestFirst, toCatalogItem, withCover } from './catalog.mapper';
import type { Exercise, ExerciseMeta, ExerciseMuscle } from './content.types';

const byPosition = <T extends { position: number }>(a: T, b: T) =>
  a.position - b.position;

const toMeta = (row: ExerciseRow, muscles: ExerciseMuscleRow[]): ExerciseMeta => ({
  ...toCatalogItem(row),
  equipment: row.equipment,
  agonists: muscles
    .filter((m) => m.role === 'agonist')
    .sort(byPosition)
    .map((m) => m.name_uk),
});

const toMuscle = (m: ExerciseMuscleRow): ExerciseMuscle => ({
  role: m.role,
  nameUk: m.name_uk,
  nameLa: m.name_la,
  note: m.note,
  model3dHref:
    m.model3d_id && m.structure3d_id
      ? pageUrl(
          `/model-3d/${encodeURIComponent(m.model3d_id)}/?s=${encodeURIComponent(m.structure3d_id)}`,
        )
      : undefined,
});

export async function listExercises(): Promise<ExerciseMeta[]> {
  const [rows, muscles] = await Promise.all([
    select('exercises'),
    select('exercise_muscles'),
  ]);
  const byExercise = groupBy(muscles, 'exercise_id');
  const metas = await Promise.all(
    rows.map((r) => withCover(toMeta(r, byExercise.get(r.id) ?? []), r)),
  );
  return metas.sort(newestFirst);
}

export async function getExercise(id: string): Promise<Exercise | null> {
  const [[row], muscles, sources] = await Promise.all([
    select('exercises', { id }),
    select('exercise_muscles', { exercise_id: id }),
    select('exercise_sources', { exercise_id: id }),
  ]);
  if (!row) return null;
  return {
    ...toMeta(row, muscles),
    lead: row.lead,
    figures: await Promise.all(
      row.figures.map(async (f) => ({
        ...f,
        image: (await fileUrl('exercise-images', f.image)) ?? '',
      })),
    ),
    phases: row.phases,
    joints: row.joints,
    technique: row.technique,
    nuances: row.nuances,
    check: row.check,
    muscles: [...muscles].sort(byPosition).map(toMuscle),
    reviewedAt: row.reviewed_at,
    sources: [...sources].sort(byPosition).map((s) => ({
      n: s.position,
      kind: s.kind,
      citation: s.citation,
      url: s.url,
      pubmed: s.pubmed,
    })),
  };
}
