/**
 * Довідник (теорія). Сторінки отримують дані лише звідси.
 * Supabase: from('guide_topics').select('*'), from('guide_structures').select('*').eq('guide_id', id).order('position'),
 * from('guide_sources').select('*').eq('guide_id', id).order('position')
 */
import type { ArticleBlock, GuideTopicRow } from '@/db/schema';
import { fileUrl, select } from '@/db/client';
import {
  groupBy,
  newestFirst,
  toCatalogItem,
  withCover,
} from './catalog.mapper';
import type { GuideTopic, GuideTopicMeta } from './content.types';

const toMeta = (
  row: GuideTopicRow,
  structureCount: number,
): GuideTopicMeta => ({
  ...toCatalogItem(row),
  structureCount,
  viewCount: row.views.length,
  position: row.position,
});

/** Теми з номером кроку — за порядком навчання, решта — після них, новіші першими */
const byStep = (a: GuideTopicMeta, b: GuideTopicMeta) =>
  (a.position ?? Infinity) - (b.position ?? Infinity) || newestFirst(a, b);

/** Картинки блоків figure — зі сховища guide-images */
const resolveBlock = async (b: ArticleBlock): Promise<ArticleBlock> =>
  b.type === 'figure'
    ? { ...b, image: (await fileUrl('guide-images', b.image)) ?? '' }
    : b;

/**
 * Схеми однієї теми (спереду, ззаду…) мають бути одного розміру й масштабу — інакше картки різної висоти
 * і тіло на видах різного зросту. Готуйте їх скриптом scripts/normalize-views.mjs.
 */
function warnUnevenViews(row: GuideTopicRow): void {
  const sizes = new Set(row.views.map((v) => `${v.width}×${v.height}`));
  if (import.meta.env.DEV && sizes.size > 1)
    console.warn(
      `[довідник] Схеми теми «${row.id}» різного розміру (${[...sizes].join(', ')}). ` +
        'Пропустіть їх через scripts/normalize-views.mjs.',
    );
}

export async function listGuideTopics(): Promise<GuideTopicMeta[]> {
  const [topics, structures] = await Promise.all([
    select('guide_topics'),
    select('guide_structures'),
  ]);
  const byTopic = groupBy(structures, 'guide_id');
  const metas = await Promise.all(
    topics.map((t) => withCover(toMeta(t, byTopic.get(t.id)?.length ?? 0), t)),
  );
  return metas.sort(byStep);
}

export async function getGuideTopic(id: string): Promise<GuideTopic | null> {
  const [[row], structures, sources] = await Promise.all([
    select('guide_topics', { id }),
    select('guide_structures', { guide_id: id }),
    select('guide_sources', { guide_id: id }),
  ]);
  if (!row) return null;
  warnUnevenViews(row);
  const sorted = [...structures].sort((a, b) => a.position - b.position);
  return {
    ...toMeta(row, sorted.length),
    lead: row.lead,
    intro: await Promise.all(row.intro.map(resolveBlock)),
    body: await Promise.all(row.body.map(resolveBlock)),
    views: await Promise.all(
      row.views.map(async (v) => ({
        ...v,
        image: (await fileUrl('guide-images', v.image)) ?? '',
      })),
    ),
    structures: sorted.map((s) => ({
      id: s.id,
      n: s.position,
      group: s.group,
      nameUk: s.name_uk,
      nameLa: s.name_la,
      nameEn: s.name_en,
      note: s.note,
      marks: s.marks,
    })),
    sources: [...sources]
      .sort((a, b) => a.position - b.position)
      .map((s) => ({
        n: s.position,
        kind: s.kind,
        citation: s.citation,
        url: s.url,
        pubmed: s.pubmed,
      })),
    structuresTitle: row.structures_title,
    quizId: row.quiz_id,
    reviewedAt: row.reviewed_at,
  };
}
