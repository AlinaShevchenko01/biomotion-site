/**
 * 3D-моделі. Сторінки отримують дані лише звідси.
 * Supabase:
 *   from('models3d').select('*')
 *   from('structures3d').select('*, anatomy_sources(citation, url)').in('model_id', ids)
 *   storage.from('models').getPublicUrl(file)
 *   rpc('check_3d_answer', { task_id, structure_id })  — перевірка на сервері, повертає true/false
 */
import { fileUrl, select } from '@/db/client';
import type { Model3dRow, Structure3dRow } from '@/db/schema';
import {
  groupBy,
  newestFirst,
  toCatalogItem,
  withCover,
} from './catalog.mapper';
import type { Model3d, Model3dMeta, Structure3d } from './content.types';

/** Чиї структури показує модель */
const sourcesOf = (row: Model3dRow) => row.includes ?? [row.id];

/**
 * Структури моделі. Якщо меш уже належить структурі з попередньої ділянки
 * (наприклад, ребра є і в тулубі, і в руці для орієнтиру), лишається перша.
 */
function structuresOf(
  row: Model3dRow,
  byModel: Map<string, Structure3dRow[]>,
): Structure3dRow[] {
  const claimed = new Set<string>();
  const out: Structure3dRow[] = [];
  for (const modelId of sourcesOf(row)) {
    for (const s of byModel.get(modelId) ?? []) {
      const meshes = s.meshes.filter((m) => !claimed.has(m));
      if (!meshes.length) continue;
      meshes.forEach((m) => claimed.add(m));
      out.push({ ...s, meshes });
    }
  }
  return out;
}

const toStructure = (
  row: Structure3dRow,
  sources: Map<string, { citation: string; url: string }>,
): Structure3d => ({
  id: row.id,
  meshes: row.meshes,
  kind: row.kind,
  layer: row.layer,
  nameUk: row.name_uk,
  nameLa: row.name_la,
  nameEn: row.name_en,
  origin: row.origin,
  insertion: row.insertion,
  action: row.action,
  description: row.description,
  source: sources.get(row.source_id) ?? { citation: '', url: '' },
});

const toMeta = (
  row: Model3dRow,
  structures: Structure3dRow[],
): Model3dMeta => ({
  ...toCatalogItem(row),
  structureCount: structures.length,
  taskCount: structures.filter((s) => s.prompt).length,
});

/** Каталог моделей: нові першими */
export async function listModels3d(): Promise<Model3dMeta[]> {
  const [models, structures] = await Promise.all([
    select('models3d'),
    select('structures3d'),
  ]);
  const byModel = groupBy(structures, 'model_id');
  const metas = await Promise.all(
    models.map((m) => withCover(toMeta(m, structuresOf(m, byModel)), m)),
  );
  return metas.filter((m) => m.structureCount > 0).sort(newestFirst);
}

/** Модель з усіма структурами і завданнями */
export async function getModel3d(id: string): Promise<Model3d | null> {
  const [[row], structures, sources] = await Promise.all([
    select('models3d', { id }),
    select('structures3d'),
    select('anatomy_sources'),
  ]);
  if (!row) return null;
  const own = structuresOf(row, groupBy(structures, 'model_id'));
  const urls = await Promise.all(row.files.map((f) => fileUrl('models', f)));
  if (!own.length || urls.some((u) => !u)) return null;
  const sourceMap = new Map(
    sources.map((s) => [s.id, { citation: s.citation, url: s.url }]),
  );
  return {
    ...toMeta(row, own),
    files: urls as string[],
    mirrorFiles: row.files
      .map((f, i) => (row.mirror_files?.includes(f) ? urls[i]! : ''))
      .filter(Boolean),
    preview: await fileUrl('model-previews', row.preview),
    credit: row.credit,
    source: row.source,
    structures: own.map((s) => toStructure(s, sourceMap)),
    tasks: own
      .filter((s) => s.prompt)
      .map((s) => ({ id: s.id, prompt: s.prompt!, deep: s.layer === 'deep' })),
  };
}

/**
 * Чи натиснув користувач на потрібну структуру.
 * Зараз рахується тут, після переходу на Supabase — серверною функцією check_3d_answer.
 */
export async function check3dAnswer(
  taskId: string,
  structureId: string,
): Promise<boolean> {
  const [task] = await select('structures3d', { id: taskId });
  return !!task && task.id === structureId;
}

/** Скільки м'язів і кісток у 3D-моделях — без завантаження самих моделей */
export async function get3dStats(): Promise<{
  models: number;
  muscles: number;
  bones: number;
}> {
  const [models, rows] = await Promise.all([
    select('models3d'),
    select('structures3d'),
  ]);
  const muscles = rows.filter((r) => r.kind === 'muscle').length;
  return { models: models.length, muscles, bones: rows.length - muscles };
}
