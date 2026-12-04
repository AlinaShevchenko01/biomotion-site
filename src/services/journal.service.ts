/**
 * Журнал тренувань (/journal/): записи, статистика для таблиць і діаграм, поради з джерелами.
 * Дані — сховище workout_log (src/storage/stores.ts), синхронізується з однойменною таблицею Supabase.
 * Видалення = запис з deleted: true, щоб воно дійшло на всі пристрої.
 *
 * Поради — лише загальні висновки рецензованих оглядів і позиції ACSM, не медичні рекомендації.
 */
import type { ArticleSource } from './content.types';
import { workoutLog } from '@/storage/stores';
import { localDay } from '@/storage/migrations';
import { pluralUk } from '@/utils/plural-uk';

export interface WorkoutSet {
  /** кг; 0 — власна вага */
  weight: number;
  reps: number;
}

export interface WorkoutExercise {
  /** id вправи з розділу «Вправи», якщо її вибрали зі списку */
  exerciseId?: string;
  name: string;
  sets: WorkoutSet[];
}

export interface Workout {
  /** РРРР-ММ-ДД */
  date: string;
  /** Назва на кшталт «День ніг» (необов'язково) */
  title: string;
  exercises: WorkoutExercise[];
  note: string;
  createdAt: string;
  deleted?: boolean;
}

export interface WorkoutRecord extends Workout {
  id: string;
}

export const MAX_EXERCISES = 20;
export const MAX_SETS = 15;

export const today = (): string => localDay(new Date());

/** Ключ вправи для групування: id з каталогу або назва без регістру */
export const exerciseKey = (e: Pick<WorkoutExercise, 'exerciseId' | 'name'>) =>
  e.exerciseId ?? `custom:${e.name.trim().toLowerCase().replace(/\s+/g, ' ')}`;

const byNewest = (a: WorkoutRecord, b: WorkoutRecord) =>
  b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt);

export function listWorkouts(): WorkoutRecord[] {
  return Object.entries(workoutLog.all())
    .map(([id, w]) => ({ ...w, id }))
    .filter((w) => !w.deleted && Array.isArray(w.exercises))
    .sort(byNewest);
}

export function getWorkout(id: string): WorkoutRecord | undefined {
  const w = workoutLog.get(id);
  return w && !w.deleted ? { ...w, id } : undefined;
}

const newId = () =>
  `w-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

/** Зберегти нове (id не задано) або змінене тренування. Порожні підходи й вправи відкидаються */
export function saveWorkout(
  w: Omit<Workout, 'createdAt'>,
  id?: string,
): string {
  const clean: Workout = {
    date: w.date,
    title: w.title.trim().slice(0, 80),
    note: w.note.trim().slice(0, 1000),
    createdAt:
      (id && workoutLog.get(id)?.createdAt) || new Date().toISOString(),
    exercises: w.exercises
      .map((e) => ({
        ...(e.exerciseId ? { exerciseId: e.exerciseId } : {}),
        name: e.name.trim().slice(0, 100),
        sets: e.sets
          .filter((s) => s.reps > 0)
          .slice(0, MAX_SETS)
          .map((s) => ({
            weight: Math.max(0, Math.round(s.weight * 100) / 100),
            reps: Math.round(s.reps),
          })),
      }))
      .filter((e) => e.name && e.sets.length)
      .slice(0, MAX_EXERCISES),
  };
  const key = id ?? newId();
  workoutLog.put(key, clean);
  return key;
}

export function deleteWorkout(id: string): void {
  const w = workoutLog.get(id);
  if (w) workoutLog.put(id, { ...w, deleted: true });
}

/** Останні тренування з різним набором вправ — для питання «Скористатися минулим тренуванням?» */
export function recentTemplates(limit = 4): WorkoutRecord[] {
  const seen = new Set<string>();
  const out: WorkoutRecord[] = [];
  for (const w of listWorkouts()) {
    const sig = `${w.title.toLowerCase()}|${w.exercises.map(exerciseKey).join(',')}`;
    if (seen.has(sig)) continue;
    seen.add(sig);
    out.push(w);
    if (out.length === limit) break;
  }
  return out;
}

/** Підходи цієї вправи з останнього тренування, де вона була */
export function lastSetsFor(
  e: Pick<WorkoutExercise, 'exerciseId' | 'name'>,
): { date: string; sets: WorkoutSet[] } | null {
  const key = exerciseKey(e);
  for (const w of listWorkouts()) {
    const found = w.exercises.find((x) => exerciseKey(x) === key);
    if (found) return { date: w.date, sets: found.sets };
  }
  return null;
}

/* ---------- Статистика ---------- */

export const setsVolume = (sets: WorkoutSet[]) =>
  sets.reduce((n, s) => n + s.weight * s.reps, 0);

export interface ExerciseSession {
  date: string;
  /** Найбільша вага за тренування */
  topWeight: number;
  /** Найбільше повторів з цією вагою */
  topReps: number;
  /** Тоннаж: сума вага × повтори */
  volume: number;
  setCount: number;
  totalReps: number;
  sets: WorkoutSet[];
}

export interface ExerciseSummary {
  key: string;
  exerciseId?: string;
  name: string;
  /** Від старих до нових; кілька записів за день зливаються в один */
  sessions: ExerciseSession[];
}

export function exerciseSummaries(
  workouts = listWorkouts(),
): ExerciseSummary[] {
  const map = new Map<string, ExerciseSummary>();
  [...workouts].reverse().forEach((w) =>
    w.exercises.forEach((e) => {
      const key = exerciseKey(e);
      const sum = map.get(key) ?? {
        key,
        exerciseId: e.exerciseId,
        name: e.name,
        sessions: [],
      };
      map.set(key, sum);
      let s = sum.sessions.find((x) => x.date === w.date);
      if (!s) {
        s = {
          date: w.date,
          topWeight: 0,
          topReps: 0,
          volume: 0,
          setCount: 0,
          totalReps: 0,
          sets: [],
        };
        sum.sessions.push(s);
      }
      e.sets.forEach((set) => {
        s.sets.push(set);
        s.setCount++;
        s.totalReps += set.reps;
        s.volume += set.weight * set.reps;
        if (
          set.weight > s.topWeight ||
          (set.weight === s.topWeight && set.reps > s.topReps)
        ) {
          s.topWeight = set.weight;
          s.topReps = set.reps;
        }
      });
    }),
  );
  return [...map.values()]
    .map((s) => ({
      ...s,
      sessions: s.sessions.sort((a, b) => a.date.localeCompare(b.date)),
    }))
    .sort(
      (a, b) =>
        b.sessions.length - a.sessions.length ||
        a.name.localeCompare(b.name, 'uk'),
    );
}

const daysAgo = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return localDay(d);
};

export interface JournalTotals {
  workouts: number;
  /** Тренувань за останні 7 днів (включно з сьогодні) */
  week: number;
  /** Робочих підходів за 7 днів */
  weekSets: number;
  /** Тоннаж за 7 днів, кг */
  weekVolume: number;
  /** Тренувань за 28 днів */
  month: number;
  exercises: number;
}

export function journalTotals(workouts = listWorkouts()): JournalTotals {
  const from7 = daysAgo(6);
  const from28 = daysAgo(27);
  const week = workouts.filter((w) => w.date >= from7);
  const allSets = (ws: WorkoutRecord[]) =>
    ws.flatMap((w) => w.exercises.flatMap((e) => e.sets));
  return {
    workouts: workouts.length,
    week: new Set(week.map((w) => w.date)).size,
    weekSets: allSets(week).length,
    weekVolume: Math.round(setsVolume(allSets(week))),
    month: new Set(workouts.filter((w) => w.date >= from28).map((w) => w.date))
      .size,
    exercises: new Set(workouts.flatMap((w) => w.exercises.map(exerciseKey)))
      .size,
  };
}

/* ---------- Поради ---------- */

/** Джерела порад. Номер n = [n] у тексті порад */
export const JOURNAL_SOURCES: ArticleSource[] = [
  {
    n: 1,
    kind: 'guideline',
    citation:
      'American College of Sports Medicine. American College of Sports Medicine position stand. Progression models in resistance training for healthy adults. Med Sci Sports Exerc. 2009;41(3):687–708.',
    url: 'https://doi.org/10.1249/MSS.0b013e3181915670',
    pubmed: 'https://pubmed.ncbi.nlm.nih.gov/19204579/',
  },
  {
    n: 2,
    kind: 'meta-analysis',
    citation:
      'Schoenfeld BJ, Ogborn D, Krieger JW. Dose-response relationship between weekly resistance training volume and increases in muscle mass: a systematic review and meta-analysis. J Sports Sci. 2017;35(11):1073–1082.',
    url: 'https://doi.org/10.1080/02640414.2016.1210197',
    pubmed: 'https://pubmed.ncbi.nlm.nih.gov/27433992/',
  },
  {
    n: 3,
    kind: 'meta-analysis',
    citation:
      'Schoenfeld BJ, Grgic J, Ogborn D, Krieger JW. Strength and hypertrophy adaptations between low- vs. high-load resistance training: a systematic review and meta-analysis. J Strength Cond Res. 2017;31(12):3508–3523.',
    url: 'https://doi.org/10.1519/JSC.0000000000002200',
    pubmed: 'https://pubmed.ncbi.nlm.nih.gov/28834797/',
  },
  {
    n: 4,
    kind: 'meta-analysis',
    citation:
      'Schoenfeld BJ, Ogborn D, Krieger JW. Effects of resistance training frequency on measures of muscle hypertrophy: a systematic review and meta-analysis. Sports Med. 2016;46(11):1689–1697.',
    url: 'https://doi.org/10.1007/s40279-016-0543-8',
    pubmed: 'https://pubmed.ncbi.nlm.nih.gov/27102172/',
  },
];

export interface JournalTip {
  id: string;
  title: string;
  /** Текст з **жирним** і посиланнями [n] на JOURNAL_SOURCES */
  text: string;
}

const fmtKg = (n: number) => `${Number(n.toFixed(2))}`;

/**
 * Поради за даними журналу: застій ваги, частота, обсяг, діапазон ваг.
 * Кожна — з посиланням на джерело; формулювання загальні, без індивідуальних призначень.
 */
export function journalTips(workouts = listWorkouts()): JournalTip[] {
  if (!workouts.length) return [];
  const tips: JournalTip[] = [];
  const sums = exerciseSummaries(workouts);

  // 1. Та сама робоча вага три тренування поспіль
  const plateau = sums.find((s) => {
    const last = s.sessions.slice(-3);
    return (
      last.length === 3 &&
      last[0].topWeight > 0 &&
      last.every((x) => x.topWeight === last[0].topWeight)
    );
  });
  if (plateau) {
    const last = plateau.sessions.slice(-3);
    const grew = last[2].topReps > last[0].topReps;
    tips.push({
      id: 'progression',
      title: `«${plateau.name}»: ${fmtKg(last[0].topWeight)} кг уже три тренування`,
      text: `${grew ? 'Повторів з цією вагою стало більше — це ознака, що вона дається легше. ' : ''}ACSM радить додавати **2–10 % ваги**, коли з поточною вагою вдається зробити на 1–2 повтори більше, ніж заплановано [1]. Якщо повторів не додається, а техніка страждає, вагу краще не підвищувати.`,
    });
  }

  // 2. Частота
  const totals = journalTotals(workouts);
  const first = workouts[workouts.length - 1].date;
  if (first <= daysAgo(13)) {
    const twoWeeks = new Set(
      workouts.filter((w) => w.date >= daysAgo(13)).map((w) => w.date),
    ).size;
    if (twoWeeks < 4)
      tips.push({
        id: 'frequency',
        title: `${twoWeeks} ${pluralUk(twoWeeks, ['тренування', 'тренування', 'тренувань'])} за два тижні`,
        text: 'Для новачків ACSM радить силові тренування **2–3 дні на тиждень** [1]. У метааналізі тренування кожної групи м’язів **двічі на тиждень** давало більший приріст м’язової маси, ніж раз на тиждень, за однакового обсягу [4].',
      });
  }

  // 3. Обсяг
  if (totals.weekSets)
    tips.push({
      id: 'volume',
      title: `${totals.weekSets} робочих підходів за 7 днів`,
      text: 'Кількість підходів пов’язана з ростом м’язів: у метааналізі більше підходів на тиждень на групу м’язів давало більший приріст м’язової маси, з поступовим (дозозалежним) зв’язком [2]. Додавайте обсяг поступово і дивіться, як відновлюєтеся.',
    });

  // 4. Діапазон ваг
  const recentSets = workouts
    .slice(0, 10)
    .flatMap((w) => w.exercises.flatMap((e) => e.sets))
    .filter((s) => s.weight > 0);
  if (recentSets.length >= 6) {
    const avgReps =
      recentSets.reduce((n, s) => n + s.reps, 0) / recentSets.length;
    tips.push(
      avgReps > 12
        ? {
            id: 'load',
            title: 'Переважно легкі ваги з великою кількістю повторів',
            text: 'М’язову масу можна наростити і з легкими, і з важкими вагами, якщо підходи близькі до відмови. А от **максимальна сила** (1ПМ) росте більше з важкими вагами — понад 60 % від 1ПМ [3]. Якщо мета — сила, додайте підходи з меншою кількістю повторів.',
          }
        : {
            id: 'load',
            title: 'Ваги і кількість повторів',
            text: 'Для **максимальної сили** важкі ваги (понад 60 % від 1ПМ) ефективніші, а м’язову масу можна однаково наростити в широкому діапазоні ваг [3]. ACSM радить новачкам працювати з вагою на **8–12 повторів** [1].',
          },
    );
  }

  return tips;
}
