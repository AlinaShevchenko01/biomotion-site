/**
 * Пов'язані матеріали і що повторити після помилок. Сторінки беруть ці дані лише звідси.
 * Карта зв'язків будується з таблиць (features/related/related-graph.ts) один раз на сторінку.
 * Supabase: ці самі таблиці через from(...).select(...), або готова карта з функції/представлення.
 */
import { select } from '@/db/client';
import {
  buildGraph,
  relatedTo,
  reviewTargets,
  type RelGraph,
  type RelKind,
  type RelatedItem,
  type RelatedOptions,
  type ReviewRefs,
  type ReviewTarget,
} from '@/features/related/related-graph';

export type { RelKind, RelatedItem, ReviewRefs, ReviewTarget };

let graph: Promise<RelGraph> | null = null;

function loadGraph(): Promise<RelGraph> {
  return (graph ??= (async () => {
    const [
      topics,
      guide_topics,
      guide_structures,
      articles,
      quizzes,
      questions,
      anatomy_terms,
      decks,
      cards,
      atlases,
      atlas_targets,
      models3d,
      structures3d,
    ] = await Promise.all([
      select('topics'),
      select('guide_topics'),
      select('guide_structures'),
      select('articles'),
      select('quizzes'),
      select('questions'),
      select('anatomy_terms'),
      select('decks'),
      select('cards'),
      select('atlases'),
      select('atlas_targets'),
      select('models3d'),
      select('structures3d'),
    ]);
    return buildGraph({
      topics,
      guide_topics,
      guide_structures,
      articles,
      quizzes,
      questions,
      anatomy_terms,
      decks,
      cards,
      atlases,
      atlas_targets,
      models3d,
      structures3d,
    });
  })());
}

/** Пов'язане з матеріалом: довідник, стаття, картки, тест, атлас, 3D */
export async function getRelated(
  kind: RelKind,
  id: string,
  opts?: RelatedOptions,
): Promise<RelatedItem[]> {
  return relatedTo(await loadGraph(), kind, id, opts);
}

/** Наступний крок після гарного результату: складніший матеріал і практика іншого виду */
export async function getNextSteps(
  kind: RelKind,
  id: string,
  limit = 3,
): Promise<RelatedItem[]> {
  const LEVEL = { b: 0, m: 1, a: 2 } as const;
  return relatedTo(await loadGraph(), kind, id, {
    limit,
    perKind: 1,
    kinds: ['quiz', 'model3d', 'deck', 'atlas'],
    // складніший тест вище за легший, а вид, відмінний від щойно пройденого, — вище за той самий
    bonus: (n, from) =>
      (n.kind === 'quiz' && LEVEL[n.level] > LEVEL[from.level] ? 25 : 0) +
      (n.kind === from.kind ? -10 : 0),
  });
}

/** Що перечитати і повторити за помилками в тесті, картках чи атласі */
export async function getReviewTargets(
  refs: ReviewRefs,
): Promise<ReviewTarget[]> {
  return reviewTargets(await loadGraph(), refs);
}
