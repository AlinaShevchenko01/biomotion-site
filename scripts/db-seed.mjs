/**
 * Переносить контент із src/db/tables/*.ts у базу Supabase.
 *
 *   npm run db:seed   → створює supabase/seed.sql
 *
 * Далі: Supabase → SQL Editor → New query → вставити вміст supabase/seed.sql → Run.
 * Скрипт можна запускати повторно: наявні рядки оновлюються за id, нові додаються,
 * порядок (seq) у вже наявних рядків не змінюється. Рядки, яких більше немає у файлах, НЕ видаляються.
 *
 * Потрібен Node 22.18+ (вміє читати .ts-файли таблиць без збирання).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const tablesDir = path.join(root, 'src/db/tables');
const out = path.join(root, 'supabase/seed.sql');

// Порядок важливий лише для читабельності: зовнішні ключі перевіряються в кінці транзакції
const ORDER = [
  'topics',
  'anatomy_sources',
  'anatomy_terms',
  'articles',
  'article_sources',
  'guide_topics',
  'guide_structures',
  'guide_sources',
  'quizzes',
  'questions',
  'decks',
  'cards',
  'atlases',
  'atlas_targets',
  'models3d',
  'structures3d',
  'exercises',
  'exercise_muscles',
  'exercise_sources',
];

const files = fs
  .readdirSync(tablesDir)
  .filter((f) => f.endsWith('.ts'))
  .map((f) => f.replace(/\.ts$/, ''));
const missing = files.filter((t) => !ORDER.includes(t));
if (missing.length) {
  console.error(
    `Нові таблиці без місця в scripts/db-seed.mjs і в міграції: ${missing.join(', ')}`,
  );
  process.exit(1);
}

// Зарезервовані слова SQL, які трапляються як назви колонок, беруться в лапки
const RESERVED = new Set([
  'group',
  'check',
  'order',
  'user',
  'default',
  'table',
  'select',
  'where',
  'limit',
  'offset',
  'primary',
  'references',
  'end',
  'case',
  'when',
  'from',
  'to',
  'all',
  'and',
  'or',
  'not',
  'null',
  'desc',
  'asc',
  'column',
  'constraint',
  'unique',
  'grant',
]);
const ident = (c) =>
  /^[a-z_][a-z0-9_]*$/.test(c) && !RESERVED.has(c) ? c : `"${c}"`;

const parts = [
  '-- Згенеровано: npm run db:seed (scripts/db-seed.mjs). Не редагуйте вручну.',
  `-- ${new Date().toISOString()}`,
  'begin;',
];
let total = 0;

for (const table of ORDER) {
  const mod = await import(
    pathToFileURL(path.join(tablesDir, `${table}.ts`)).href
  );
  const rows = mod.rows;
  if (!Array.isArray(rows) || !rows.length) continue;

  const ids = new Set();
  for (const r of rows) {
    if (ids.has(r.id)) {
      console.error(`${table}: id «${r.id}» повторюється`);
      process.exit(1);
    }
    ids.add(r.id);
  }

  const cols = [...new Set(rows.flatMap((r) => Object.keys(r)))];
  const json = JSON.stringify(rows);
  if (json.includes('$json$'))
    throw new Error(`${table}: текст містить $json$`);
  const list = cols.map(ident).join(', ');
  const update = cols
    .filter((c) => c !== 'id')
    .map((c) => `${ident(c)} = excluded.${ident(c)}`)
    .join(', ');

  parts.push(
    '',
    `-- ${table}: ${rows.length}`,
    `insert into public.${table} (${list})`,
    `select ${list} from jsonb_populate_recordset(null::public.${table}, $json$${json}$json$::jsonb)`,
    `on conflict (id) do update set ${update};`,
  );
  total += rows.length;
  console.log(`${table.padEnd(18)} ${rows.length}`);
}

parts.push('', 'commit;', '');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, parts.join('\n'));
const kb = Math.round(fs.statSync(out).size / 1024);
console.log(`\nГотово: ${total} рядків → supabase/seed.sql (${kb} КБ)`);
