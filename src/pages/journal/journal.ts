import { initLayout } from '@/core/layout';
import { rich, sourcesHtml } from '@/components/article-blocks/article-blocks';
import { AUTH_CHANGED, currentAccount } from '@/services/auth.service';
import type { ExerciseMeta } from '@/services/content.types';
import { getExercise, listExercises } from '@/services/exercise.service';
import {
  deleteWorkout,
  exerciseKey,
  exerciseSummaries,
  getWorkout,
  journalTips,
  journalTotals,
  JOURNAL_SOURCES,
  lastSetsFor,
  listWorkouts,
  MAX_EXERCISES,
  MAX_SETS,
  recentTemplates,
  saveWorkout,
  setsVolume,
  today,
  type ExerciseSummary,
  type WorkoutExercise,
  type WorkoutRecord,
  type WorkoutSet,
} from '@/services/journal.service';
import { STORE_CHANGED } from '@/storage/local-store';
import { escapeHtml } from '@/utils/escape-html';
import { formatDateUk } from '@/utils/format-date-uk';
import { pluralUk } from '@/utils/plural-uk';
import { qs, qsa } from '@/utils/qs';
import { storage } from '@/utils/storage';
import { pageUrl } from '@/utils/url';

initLayout();

/*
 * Тестовий доступ без акаунта: /journal/?preview=1 (запам'ятовується в браузері, ?preview=0 — вимкнути).
 * Записи лежать лише в цьому браузері і переходять в акаунт при першому вході, як інший прогрес гостя.
 */
const PREVIEW_KEY = 'bm-journal-preview';
const previewParam = new URLSearchParams(location.search).get('preview');
if (previewParam === '1') storage.set(PREVIEW_KEY, '1');
if (previewParam === '0') storage.remove(PREVIEW_KEY);
if (storage.get(PREVIEW_KEY) === '1')
  document.documentElement.dataset.journalPreview = '';

/* ---------- Стан ---------- */

interface DraftSet {
  weight: string;
  reps: string;
}
interface DraftExercise {
  name: string;
  sets: DraftSet[];
}

let catalog: ExerciseMeta[] = [];
let draft: DraftExercise[] = [];
/** id тренування, яке редагуємо; null — нове */
let editingId: string | null = null;
let selectedKey: string | null = null;
let historyShown = 10;

const form = qs<HTMLFormElement>('[data-jr-form]')!;
const list = qs('[data-jr-exercises]')!;
const dateInput = qs<HTMLInputElement>('[data-jr-date]')!;
const titleInput = qs<HTMLInputElement>('[data-jr-title]')!;
const noteInput = qs<HTMLTextAreaElement>('[data-jr-note]')!;

const emptySet = (): DraftSet => ({ weight: '', reps: '' });
const emptyExercise = (): DraftExercise => ({ name: '', sets: [emptySet()] });
const toDraftSets = (sets: WorkoutSet[]): DraftSet[] =>
  sets.map((s) => ({ weight: String(s.weight), reps: String(s.reps) }));

const fmt = (n: number) =>
  Number(n.toFixed(2)).toLocaleString('uk-UA', { maximumFractionDigits: 2 });
const shortDate = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('uk-UA', {
    day: 'numeric',
    month: 'short',
  });
const setsText = (sets: WorkoutSet[]) =>
  sets
    .map((s) => (s.weight ? `${fmt(s.weight)}×${s.reps}` : `${s.reps} повт.`))
    .join(', ');
const exerciseUrl = (id: string) =>
  pageUrl(`/exercise/?id=${encodeURIComponent(id)}`);

/** Вправа з каталогу за назвою (без регістру) */
const findCatalog = (name: string) => {
  const n = name.trim().toLowerCase();
  return n ? catalog.find((e) => e.title.toLowerCase() === n) : undefined;
};
const toExercise = (
  d: DraftExercise,
): Pick<WorkoutExercise, 'exerciseId' | 'name'> => ({
  exerciseId: findCatalog(d.name)?.id,
  name: findCatalog(d.name)?.title ?? d.name.trim(),
});

/* ---------- Форма ---------- */

function hintHtml(d: DraftExercise): string {
  if (!d.name.trim()) return '';
  const ex = toExercise(d);
  const last = lastSetsFor(ex);
  const cat = ex.exerciseId
    ? ` <a href="${exerciseUrl(ex.exerciseId)}" target="_blank" rel="noopener">Розбір вправи ↗</a>`
    : '';
  if (!last)
    return ex.exerciseId
      ? `Вправа з нашого каталогу.${cat}`
      : 'Своя вправа — її теж буде видно на діаграмах.';
  return `Минулого разу (${shortDate(last.date)}): ${escapeHtml(setsText(last.sets))}
    <button type="button" class="jr-link" data-fill-last>Підставити</button>${cat}`;
}

function renderForm(): void {
  list.innerHTML = draft
    .map(
      (d, i) => `<li class="jr-ex" data-i="${i}">
        <div class="jr-ex__head">
          <span class="jr-ex__n" aria-hidden="true">${i + 1}</span>
          <input
            class="jr-input"
            type="text"
            list="jr-exercise-list"
            maxlength="100"
            autocomplete="off"
            placeholder="Почніть вводити назву вправи"
            aria-label="Вправа ${i + 1}"
            value="${escapeHtml(d.name)}"
            data-ex-name
          />
          <button type="button" class="jr-icon" data-ex-remove aria-label="Прибрати вправу ${i + 1}" ${draft.length === 1 ? 'hidden' : ''}>✕</button>
        </div>
        <p class="jr-ex__hint" data-ex-hint>${hintHtml(d)}</p>
        <table class="jr-sets">
          <thead><tr><th scope="col">Підхід</th><th scope="col">Вага, кг</th><th scope="col">Повтори</th><th><span hidden>Дії</span></th></tr></thead>
          <tbody>
            ${d.sets
              .map(
                (s, j) => `<tr data-j="${j}">
                  <td>${j + 1}</td>
                  <td><input class="jr-input jr-num" type="number" inputmode="decimal" min="0" max="1000" step="0.5" placeholder="0" aria-label="Вага, підхід ${j + 1}" value="${escapeHtml(s.weight)}" data-set-weight /></td>
                  <td><input class="jr-input jr-num" type="number" inputmode="numeric" min="1" max="500" step="1" placeholder="—" aria-label="Повтори, підхід ${j + 1}" value="${escapeHtml(s.reps)}" data-set-reps /></td>
                  <td><button type="button" class="jr-icon" data-set-remove aria-label="Прибрати підхід ${j + 1}" ${d.sets.length === 1 ? 'hidden' : ''}>✕</button></td>
                </tr>`,
              )
              .join('')}
          </tbody>
        </table>
        <button type="button" class="jr-link" data-set-add ${d.sets.length >= MAX_SETS ? 'hidden' : ''}>+ Підхід</button>
        <small class="jr-ex__note">Вага 0 — власна вага.</small>
      </li>`,
    )
    .join('');
  qs<HTMLButtonElement>('[data-jr-add-exercise]')!.hidden =
    draft.length >= MAX_EXERCISES;
}

const rowOf = (el: Element) => {
  const li = el.closest<HTMLElement>('[data-i]');
  const tr = el.closest<HTMLElement>('[data-j]');
  return {
    li,
    i: Number(li?.dataset.i ?? -1),
    j: Number(tr?.dataset.j ?? -1),
  };
};

list.addEventListener('input', (e) => {
  const t = e.target as HTMLInputElement;
  const { i, j } = rowOf(t);
  const d = draft[i];
  if (!d) return;
  if (t.matches('[data-ex-name]')) d.name = t.value;
  else if (t.matches('[data-set-weight]')) d.sets[j].weight = t.value;
  else if (t.matches('[data-set-reps]')) d.sets[j].reps = t.value;
});

// підказку «Минулого разу» оновлюємо, коли назву вибрали або дописали
list.addEventListener('change', (e) => {
  const t = e.target as HTMLInputElement;
  if (!t.matches('[data-ex-name]')) return;
  const { li, i } = rowOf(t);
  const d = draft[i];
  if (!d || !li) return;
  const cat = findCatalog(d.name);
  if (cat && cat.title !== d.name) t.value = d.name = cat.title;
  qs('[data-ex-hint]', li)!.innerHTML = hintHtml(d);
});

list.addEventListener('click', (e) => {
  const t = (e.target as HTMLElement).closest<HTMLElement>('button');
  if (!t) return;
  const { i, j } = rowOf(t);
  const d = draft[i];
  if (!d) return;
  if (t.matches('[data-ex-remove]')) draft.splice(i, 1);
  else if (t.matches('[data-set-remove]')) d.sets.splice(j, 1);
  else if (t.matches('[data-set-add]')) {
    // новий підхід — з тією самою вагою, що й попередній
    const prev = d.sets[d.sets.length - 1];
    d.sets.push({ weight: prev?.weight ?? '', reps: prev?.reps ?? '' });
  } else if (t.matches('[data-fill-last]')) {
    const last = lastSetsFor(toExercise(d));
    if (last) d.sets = toDraftSets(last.sets);
  } else return;
  renderForm();
  if (t.matches('[data-set-add]'))
    qsa<HTMLInputElement>(`[data-i="${i}"] [data-set-weight]`).at(-1)?.focus();
});

qs('[data-jr-add-exercise]')!.addEventListener('click', () => {
  draft.push(emptyExercise());
  renderForm();
  qsa<HTMLInputElement>('[data-ex-name]').at(-1)?.focus();
});

function fillFrom(w: WorkoutRecord, keepDate: boolean): void {
  draft = w.exercises.map((e) => ({ name: e.name, sets: toDraftSets(e.sets) }));
  if (!draft.length) draft = [emptyExercise()];
  titleInput.value = w.title;
  noteInput.value = keepDate ? w.note : '';
  dateInput.value = keepDate ? w.date : today();
  renderForm();
}

function resetForm(): void {
  editingId = null;
  draft = [emptyExercise()];
  dateInput.value = today();
  dateInput.max = today();
  titleInput.value = '';
  noteInput.value = '';
  qs('[data-jr-form-title]')!.textContent = 'Нове тренування';
  qs<HTMLButtonElement>('[data-jr-cancel]')!.hidden = true;
  qs<HTMLButtonElement>('[data-jr-new]')!.hidden = true;
  qs('[data-jr-save]')!.textContent = 'Зберегти тренування';
  qs('[data-jr-error]')!.textContent = '';
  renderForm();
  renderReuse();
}

/** «Скористатися минулим тренуванням?» — до 4 останніх різних тренувань */
function renderReuse(): void {
  const box = qs('[data-jr-reuse]')!;
  const templates = editingId ? [] : recentTemplates(4);
  box.hidden = !templates.length;
  qs('[data-jr-reuse-list]')!.innerHTML =
    templates
      .map(
        (
          w,
        ) => `<button type="button" class="jr-reuse__item" data-reuse="${escapeHtml(w.id)}">
          <b>${escapeHtml(w.title || shortDate(w.date))}</b>
          <span>${w.title ? `${shortDate(w.date)} · ` : ''}${escapeHtml(w.exercises.map((e) => e.name).join(', '))}</span>
        </button>`,
      )
      .join('') +
    '<button type="button" class="jr-reuse__item jr-reuse__item--new" data-reuse="">Ні, почати з нуля</button>';
}

qs('[data-jr-reuse-list]')!.addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>('[data-reuse]');
  if (!b) return;
  qsa('[data-reuse]').forEach((x) =>
    x.setAttribute('aria-pressed', String(x === b)),
  );
  const w = b.dataset.reuse ? getWorkout(b.dataset.reuse) : undefined;
  if (w) fillFrom(w, false);
  else {
    draft = [emptyExercise()];
    titleInput.value = '';
    renderForm();
  }
  qs<HTMLInputElement>('[data-set-weight], [data-ex-name]', list)?.focus();
});

function startEdit(id: string): void {
  const w = getWorkout(id);
  if (!w) return;
  editingId = id;
  fillFrom(w, true);
  qs('[data-jr-form-title]')!.textContent =
    `Редагування: ${formatDateUk(w.date)}`;
  qs<HTMLButtonElement>('[data-jr-cancel]')!.hidden = false;
  qs<HTMLButtonElement>('[data-jr-new]')!.hidden = false;
  qs('[data-jr-save]')!.textContent = 'Зберегти зміни';
  qs('[data-jr-reuse]')!.hidden = true;
  qs('.jr-form-block')!.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

qs('[data-jr-cancel]')!.addEventListener('click', resetForm);
qs('[data-jr-new]')!.addEventListener('click', resetForm);

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const error = qs('[data-jr-error]')!;
  const num = (v: string) => Number(String(v).replace(',', '.'));
  const exercises: WorkoutExercise[] = draft
    .filter((d) => d.name.trim())
    .map((d) => ({
      ...toExercise(d),
      sets: d.sets
        .map((s) => ({ weight: num(s.weight) || 0, reps: num(s.reps) || 0 }))
        .filter((s) => s.reps > 0),
    }));
  const bad = !dateInput.value
    ? 'Вкажіть дату тренування.'
    : !exercises.length
      ? 'Додайте хоча б одну вправу.'
      : exercises.find((x) => !x.sets.length)
        ? `Вкажіть повтори хоча б для одного підходу у вправі «${exercises.find((x) => !x.sets.length)!.name}».`
        : exercises
              .flatMap((x) => x.sets)
              .some((s) => s.weight > 1000 || s.reps > 500 || s.weight < 0)
          ? 'Перевірте вагу (до 1000 кг) і повтори (до 500).'
          : '';
  error.textContent = bad;
  if (bad) return;

  saveWorkout(
    {
      date: dateInput.value,
      title: titleInput.value,
      note: noteInput.value,
      exercises,
    },
    editingId ?? undefined,
  );
  const status = qs('[data-jr-status]')!;
  status.textContent = editingId
    ? 'Зміни збережено ✓'
    : 'Тренування збережено ✓';
  window.setTimeout(() => (status.textContent = ''), 4000);
  selectedKey = exerciseKey(exercises[0]);
  resetForm();
  renderData();
});

/* ---------- Діаграми ---------- */

interface Point {
  label: string;
  value: number;
}

function niceMax(v: number): number {
  if (v <= 0) return 10;
  const p = 10 ** Math.floor(Math.log10(v));
  return [1, 2, 2.5, 5, 10].map((m) => m * p).find((m) => m >= v) ?? v;
}

/** SVG-діаграма: лінія (робоча вага) або стовпчики (тоннаж) */
function chart(points: Point[], kind: 'line' | 'bar', unit: string): string {
  const W = 560;
  const H = 220;
  const L = 44;
  const R = 12;
  const T = 14;
  const B = 30;
  const values = points.map((p) => p.value);
  const top = Math.max(...values);
  // стовпчики — від нуля; лінія ваги — від «круглого» числа нижче мінімуму, щоб було видно зміни
  let min = 0;
  if (kind === 'line') {
    const spread = Math.max(top - Math.min(...values), top * 0.1, 1);
    min = Math.max(0, Math.floor((Math.min(...values) - spread) / 5) * 5);
  }
  const max = min + niceMax((top - min) * (kind === 'line' ? 1.15 : 1));
  const iw = W - L - R;
  const ih = H - T - B;
  const step = iw / Math.max(points.length, 1);
  const x = (i: number) => L + step * i + step / 2;
  const y = (v: number) => T + ih - ((v - min) / (max - min)) * ih;
  const labelEvery = Math.ceil(points.length / 7);

  const grid = [0, 0.25, 0.5, 0.75, 1]
    .map((f) => {
      const v = min + (max - min) * f;
      return `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" class="jr-grid"/>
        <text x="${L - 6}" y="${y(v) + 4}" text-anchor="end" class="jr-axis">${fmt(v)}</text>`;
    })
    .join('');
  const xLabels = points
    .map((p, i) =>
      i % labelEvery === 0 || i === points.length - 1
        ? `<text x="${x(i)}" y="${H - 8}" text-anchor="middle" class="jr-axis">${escapeHtml(p.label)}</text>`
        : '',
    )
    .join('');
  const title = (p: Point) =>
    `<title>${escapeHtml(p.label)}: ${fmt(p.value)} ${unit}</title>`;

  const marks =
    kind === 'bar'
      ? points
          .map((p, i) => {
            const w = Math.min(36, step * 0.6);
            return `<rect x="${x(i) - w / 2}" y="${y(p.value)}" width="${w}" height="${Math.max(0, T + ih - y(p.value))}" rx="4" class="jr-bar">${title(p)}</rect>`;
          })
          .join('')
      : `<polyline points="${points.map((p, i) => `${x(i)},${y(p.value)}`).join(' ')}" class="jr-line"/>` +
        points
          .map(
            (p, i) =>
              `<circle cx="${x(i)}" cy="${y(p.value)}" r="4.5" class="jr-dot">${title(p)}</circle>` +
              (points.length <= 12
                ? `<text x="${x(i)}" y="${y(p.value) - 9}" text-anchor="middle" class="jr-val">${fmt(p.value)}</text>`
                : ''),
          )
          .join('');

  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${kind === 'bar' ? 'Тоннаж' : 'Робоча вага'} за тренуваннями">${grid}${marks}${xLabels}</svg>`;
}

/* ---------- Дані ---------- */

async function renderBreakdown(sum: ExerciseSummary): Promise<void> {
  const box = qs('[data-jr-breakdown]')!;
  box.hidden = true;
  if (!sum.exerciseId) return;
  const ex = await getExercise(sum.exerciseId);
  if (!ex || selectedKey !== sum.key) return;
  const noRefs = (t: string) => rich(t.replace(/\s*\[\d+(?:,\s*\d+)*\]/g, ''));
  box.innerHTML = `<h3>З нашого розбору: ${escapeHtml(ex.title)}</h3>
    <ul>${ex.technique
      .slice(0, 3)
      .map((t) => `<li>${noRefs(t)}</li>`)
      .join('')}</ul>
    ${ex.nuances.length ? `<p class="jr-breakdown__more">Також у розборі: ${ex.nuances.map((n) => escapeHtml(n.title)).join(' · ')}</p>` : ''}
    <a class="btn btn--outline btn--sm" href="${exerciseUrl(ex.id)}">Повний розбір із джерелами →</a>`;
  box.hidden = false;
}

function renderProgress(sums: ExerciseSummary[]): void {
  const block = qs('[data-jr-progress]')!;
  block.hidden = !sums.length;
  if (!sums.length) return;
  if (!selectedKey || !sums.some((s) => s.key === selectedKey))
    selectedKey = sums[0].key;
  const select = qs<HTMLSelectElement>('[data-jr-ex-select]')!;
  select.innerHTML = sums
    .map(
      (s) =>
        `<option value="${escapeHtml(s.key)}" ${s.key === selectedKey ? 'selected' : ''}>${escapeHtml(s.name)} (${s.sessions.length})</option>`,
    )
    .join('');
  const sum = sums.find((s) => s.key === selectedKey)!;
  const sessions = sum.sessions.slice(-20);

  const weighted = sessions.some((s) => s.topWeight > 0);
  qs('[data-jr-chart-weight]')!.innerHTML = weighted
    ? chart(
        sessions.map((s) => ({ label: shortDate(s.date), value: s.topWeight })),
        'line',
        'кг',
      )
    : chart(
        sessions.map((s) => ({ label: shortDate(s.date), value: s.totalReps })),
        'line',
        'повт.',
      );
  qs('[data-jr-chart-weight]')!.previousElementSibling!.innerHTML = weighted
    ? 'Робоча вага, кг <small>найбільша вага за тренування</small>'
    : 'Повтори <small>усього за тренування (власна вага)</small>';
  qs('[data-jr-chart-volume]')!.innerHTML = weighted
    ? chart(
        sessions.map((s) => ({ label: shortDate(s.date), value: s.volume })),
        'bar',
        'кг',
      )
    : chart(
        sessions.map((s) => ({ label: shortDate(s.date), value: s.setCount })),
        'bar',
        'підх.',
      );
  qs('[data-jr-chart-volume]')!.previousElementSibling!.innerHTML = weighted
    ? 'Тоннаж, кг <small>сума «вага × повтори» за тренування</small>'
    : 'Підходи <small>за тренування</small>';

  const rows = [...sum.sessions].reverse().slice(0, 10);
  qs('[data-jr-ex-table]')!.innerHTML = `<thead><tr>
      <th scope="col">Дата</th><th scope="col">Підходи (вага×повтори)</th>
      <th scope="col">Робоча вага</th><th scope="col">Тоннаж</th></tr></thead>
    <tbody>${rows
      .map((s, i) => {
        const prev = rows[i + 1];
        const diff = prev ? s.topWeight - prev.topWeight : 0;
        return `<tr>
          <td>${escapeHtml(shortDate(s.date))}</td>
          <td>${escapeHtml(setsText(s.sets))}</td>
          <td>${s.topWeight ? `${fmt(s.topWeight)} кг` : '—'}${diff ? ` <span class="jr-diff ${diff > 0 ? 'up' : 'down'}">${diff > 0 ? '+' : '−'}${fmt(Math.abs(diff))}</span>` : ''}</td>
          <td>${s.volume ? `${fmt(s.volume)} кг` : '—'}</td>
        </tr>`;
      })
      .join('')}</tbody>`;
  void renderBreakdown(sum);
}

qs<HTMLSelectElement>('[data-jr-ex-select]')!.addEventListener(
  'change',
  (e) => {
    selectedKey = (e.target as HTMLSelectElement).value;
    renderProgress(exerciseSummaries());
  },
);

function renderTips(workouts: WorkoutRecord[]): void {
  const tips = journalTips(workouts);
  qs('[data-jr-tips-block]')!.hidden = !tips.length;
  qs('[data-jr-tips]')!.innerHTML = tips
    .map(
      (t) =>
        `<li class="jr-tip"><h3>${escapeHtml(t.title)}</h3><p>${rich(t.text)}</p></li>`,
    )
    .join('');
  const used = new Set(
    tips.flatMap((t) =>
      [...t.text.matchAll(/\[(\d+)\]/g)].map((m) => Number(m[1])),
    ),
  );
  qs('[data-jr-sources]')!.innerHTML = sourcesHtml(
    JOURNAL_SOURCES.filter((s) => used.has(s.n)),
  );
}

// посилання [n] у порадах відкривають список джерел
qs('[data-jr-tips]')!.addEventListener('click', (e) => {
  if ((e.target as HTMLElement).closest('.ref a'))
    qs<HTMLDetailsElement>('.jr-sources')!.open = true;
});

function renderHistory(workouts: WorkoutRecord[]): void {
  qs('[data-jr-history-block]')!.hidden = !workouts.length;
  qs('[data-jr-history]')!.innerHTML = workouts
    .slice(0, historyShown)
    .map((w) => {
      const sets = w.exercises.reduce((n, e) => n + e.sets.length, 0);
      const volume = setsVolume(w.exercises.flatMap((e) => e.sets));
      return `<li class="jr-workout">
        <div class="jr-workout__head">
          <div>
            <b>${escapeHtml(formatDateUk(w.date))}</b>${w.title ? ` · ${escapeHtml(w.title)}` : ''}
            <small>${w.exercises.length} ${pluralUk(w.exercises.length, ['вправа', 'вправи', 'вправ'])} · ${sets} ${pluralUk(sets, ['підхід', 'підходи', 'підходів'])}${volume ? ` · ${fmt(volume)} кг` : ''}</small>
          </div>
          <div class="jr-workout__actions">
            <button type="button" class="jr-link" data-edit="${escapeHtml(w.id)}">Змінити</button>
            <button type="button" class="jr-link jr-link--danger" data-delete="${escapeHtml(w.id)}">Видалити</button>
          </div>
        </div>
        <ul>${w.exercises
          .map(
            (e) =>
              `<li><span>${e.exerciseId ? `<a href="${exerciseUrl(e.exerciseId)}">${escapeHtml(e.name)}</a>` : escapeHtml(e.name)}</span> <em>${escapeHtml(setsText(e.sets))}</em></li>`,
          )
          .join('')}</ul>
        ${w.note ? `<p class="jr-workout__note">${escapeHtml(w.note)}</p>` : ''}
      </li>`;
    })
    .join('');
  qs<HTMLButtonElement>('[data-jr-more]')!.hidden =
    workouts.length <= historyShown;
}

qs('[data-jr-history]')!.addEventListener('click', (e) => {
  const t = (e.target as HTMLElement).closest<HTMLElement>(
    '[data-edit], [data-delete]',
  );
  if (!t) return;
  if (t.dataset.edit) return startEdit(t.dataset.edit);
  const w = getWorkout(t.dataset.delete!);
  if (!w || !confirm(`Видалити тренування від ${formatDateUk(w.date)}?`))
    return;
  deleteWorkout(w.id);
  if (editingId === w.id) resetForm();
  renderData();
});

qs('[data-jr-more]')!.addEventListener('click', () => {
  historyShown += 20;
  renderHistory(listWorkouts());
});

function renderTotals(workouts: WorkoutRecord[]): void {
  const t = journalTotals(workouts);
  qs('[data-jr-week]')!.textContent = String(t.week);
  qs('[data-jr-sets]')!.textContent = String(t.weekSets);
  qs('[data-jr-volume]')!.textContent = fmt(t.weekVolume);
  qs('[data-jr-month]')!.textContent = String(t.month);
}

function renderData(): void {
  const workouts = listWorkouts();
  qs('[data-jr-empty]')!.hidden = Boolean(workouts.length);
  renderTotals(workouts);
  renderProgress(exerciseSummaries(workouts));
  renderTips(workouts);
  renderHistory(workouts);
  if (!editingId) renderReuse();
}

/* ---------- PDF: звіт для друку ---------- */

/** Звіт з усіма вправами; браузер зберігає його в PDF через вікно друку */
function renderReport(): void {
  const workouts = listWorkouts();
  const sums = exerciseSummaries(workouts);
  const totals = journalTotals(workouts);
  const tips = journalTips(workouts);
  const account = currentAccount();
  const first = workouts.at(-1)?.date;
  const last = workouts[0]?.date;
  const used = new Set(
    tips.flatMap((t) =>
      [...t.text.matchAll(/\[(\d+)\]/g)].map((m) => Number(m[1])),
    ),
  );

  const exerciseHtml = (sum: ExerciseSummary) => {
    const sessions = sum.sessions.slice(-20);
    const weighted = sessions.some((x) => x.topWeight > 0);
    const pts = (f: (x: (typeof sessions)[number]) => number) =>
      sessions.map((x) => ({ label: shortDate(x.date), value: f(x) }));
    const best = Math.max(...sum.sessions.map((x) => x.topWeight));
    const firstW = sum.sessions[0].topWeight;
    const lastW = sum.sessions[sum.sessions.length - 1].topWeight;
    return `<article class="jr-report__ex">
      <h3>${escapeHtml(sum.name)}</h3>
      <p class="jr-report__meta">${sum.sessions.length} ${pluralUk(sum.sessions.length, ['тренування', 'тренування', 'тренувань'])}${
        weighted
          ? ` · робоча вага ${fmt(firstW)} → ${fmt(lastW)} кг · найбільша ${fmt(best)} кг`
          : ''
      }</p>
      <div class="jr-report__charts">
        <figure class="jr-chart"><figcaption>${weighted ? 'Робоча вага, кг' : 'Повтори за тренування'}</figcaption>
          ${
            weighted
              ? chart(
                  pts((x) => x.topWeight),
                  'line',
                  'кг',
                )
              : chart(
                  pts((x) => x.totalReps),
                  'line',
                  'повт.',
                )
          }</figure>
        <figure class="jr-chart"><figcaption>${weighted ? 'Тоннаж, кг' : 'Підходи за тренування'}</figcaption>
          ${
            weighted
              ? chart(
                  pts((x) => x.volume),
                  'bar',
                  'кг',
                )
              : chart(
                  pts((x) => x.setCount),
                  'bar',
                  'підх.',
                )
          }</figure>
      </div>
      <table class="jr-table">
        <thead><tr><th>Дата</th><th>Підходи (вага×повтори)</th><th>Робоча вага</th><th>Тоннаж</th></tr></thead>
        <tbody>${[...sum.sessions]
          .reverse()
          .map(
            (
              x,
            ) => `<tr><td>${escapeHtml(formatDateUk(x.date))}</td><td>${escapeHtml(setsText(x.sets))}</td>
              <td>${x.topWeight ? `${fmt(x.topWeight)} кг` : '—'}</td><td>${x.volume ? `${fmt(x.volume)} кг` : '—'}</td></tr>`,
          )
          .join('')}</tbody>
      </table>
    </article>`;
  };

  qs('[data-jr-report]')!.innerHTML = `
    <header class="jr-report__head">
      <p class="jr-report__brand">BioMotion · Журнал тренувань</p>
      <h1>Мої результати</h1>
      <p>${account ? `${escapeHtml(account.name)} · ` : ''}${
        first && last
          ? `${escapeHtml(formatDateUk(first))} — ${escapeHtml(formatDateUk(last))}`
          : ''
      } · звіт від ${escapeHtml(formatDateUk(today()))}</p>
    </header>
    <ul class="jr-report__totals">
      <li><b>${totals.workouts}</b> ${pluralUk(totals.workouts, ['тренування', 'тренування', 'тренувань'])}</li>
      <li><b>${totals.exercises}</b> ${pluralUk(totals.exercises, ['вправа', 'вправи', 'вправ'])}</li>
      <li><b>${totals.month}</b> тренувань за 4 тижні</li>
      <li><b>${fmt(totals.weekVolume)}</b> кг тоннаж за 7 днів</li>
    </ul>
    <h2>Прогрес у вправах</h2>
    ${sums.map(exerciseHtml).join('')}
    <h2>Усі тренування</h2>
    <ol class="jr-report__list">${workouts
      .map(
        (
          w,
        ) => `<li><b>${escapeHtml(formatDateUk(w.date))}</b>${w.title ? ` · ${escapeHtml(w.title)}` : ''}
          <ul>${w.exercises.map((e) => `<li>${escapeHtml(e.name)}: ${escapeHtml(setsText(e.sets))}</li>`).join('')}</ul>
          ${w.note ? `<p>${escapeHtml(w.note)}</p>` : ''}</li>`,
      )
      .join('')}</ol>
    ${
      tips.length
        ? `<h2>Що кажуть дослідження</h2>
      <p class="jr-report__note">Загальна інформація з оглядів і метааналізів, не медична порада і не індивідуальна програма.</p>
      <ul class="jr-report__tips">${tips.map((t) => `<li><b>${escapeHtml(t.title)}.</b> ${rich(t.text)}</li>`).join('')}</ul>
      <h2>Джерела</h2>
      <ol class="jr-report__sources">${sourcesHtml(JOURNAL_SOURCES.filter((x) => used.has(x.n)))}</ol>`
        : ''
    }`;
}

qs('[data-jr-pdf]')!.addEventListener('click', () => {
  renderReport();
  const prevTitle = document.title;
  // назва документа = запропонована назва PDF-файлу
  document.title = `BioMotion — журнал тренувань ${today()}`;
  document.documentElement.classList.add('jr-printing');
  window.addEventListener(
    'afterprint',
    () => {
      document.documentElement.classList.remove('jr-printing');
      document.title = prevTitle;
    },
    { once: true },
  );
  window.print();
});

/* ---------- Старт ---------- */

async function loadCatalog(): Promise<void> {
  catalog = await listExercises();
  qs('[data-jr-datalist]')!.innerHTML = catalog
    .map(
      (e) =>
        `<option value="${escapeHtml(e.title)}">${escapeHtml(e.equipment)}</option>`,
    )
    .join('');
  renderForm();
}

resetForm();
renderData();
void loadCatalog();

// дані прийшли з іншого пристрою або людина увійшла/вийшла
window.addEventListener(STORE_CHANGED, (e) => {
  const d = (e as CustomEvent<{ store: string; local: boolean }>).detail;
  if (d.store === 'workout_log' && !d.local) renderData();
});
window.addEventListener(AUTH_CHANGED, () => {
  if (!currentAccount()) resetForm();
  renderData();
});
