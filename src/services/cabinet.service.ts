/**
 * Особистий кабінет: зведення прогресу з даних користувача (progress.service) і довідкових таблиць.
 * Нічого не зберігає — лише рахує. Коли з'явиться сервер, ці підрахунки можна буде перенести
 * у view або rpc у Supabase, а сторінка не зміниться.
 */
import { select } from '@/db/client';
import {
  deckProgress,
  streakDays,
} from '@/features/spaced-repetition/spaced-repetition';
import {
  MISTAKES_QUIZ_ID,
  progress,
  type ActivityDay,
  type QuizHistoryEntry,
} from './progress.service';
import { localDay } from '@/storage/migrations';

export interface TopicStat {
  id: string;
  title: string;
  quizzes: { total: number; done: number; avg: number | null };
  cards: { total: number; learned: number; learning: number };
  atlas: { total: number; done: number };
  models3d: { total: number; done: number };
}

/** Структура, з якою найчастіше помиляються (за тестами і «Знайди м'яз») */
export interface WeakSpot {
  name: string;
  latin: string;
  kind: 'bone' | 'muscle' | 'joint' | 'structure';
  wrong: number;
  total: number;
  /** Де потренуватися: тест чи 3D-модель, де помилок найбільше */
  practice: { kind: 'quiz' | 'model3d'; id: string; title: string };
}

export interface HistoryItem extends QuizHistoryEntry {
  title: string;
  /** Тест ще існує — можна відкрити */
  exists: boolean;
}

export interface CabinetData {
  hasAnyData: boolean;
  totals: {
    quizzesDone: number;
    quizzesTotal: number;
    avgPercent: number | null;
    openMistakes: number;
    cardsLearned: number;
    cardsTotal: number;
    structuresFound: number;
  };
  streak: { current: number; best: number; activeDays: number; today: boolean };
  /** Останні 12 тижнів по днях (від найстарішого), для календаря активності */
  calendar: { day: string; total: number; detail: ActivityDay | null }[];
  topics: TopicStat[];
  weak: WeakSpot[];
  history: HistoryItem[];
}

const pct = (correct: number, total: number) =>
  total ? Math.round((correct / total) * 100) : 0;

/** Найдовша серія днів поспіль за весь час */
function bestStreak(days: string[]): number {
  const sorted = [...new Set(days)].sort();
  let best = 0;
  let run = 0;
  let prev: Date | null = null;
  for (const d of sorted) {
    const cur = new Date(`${d}T12:00:00`);
    run =
      prev && Math.round((cur.getTime() - prev.getTime()) / 86_400_000) === 1
        ? run + 1
        : 1;
    best = Math.max(best, run);
    prev = cur;
  }
  return best;
}

const CALENDAR_WEEKS = 12;

function buildCalendar(activity: Record<string, ActivityDay>) {
  const today = new Date();
  // календар закінчується неділею поточного тижня, починається з понеділка
  const end = new Date(today);
  end.setDate(end.getDate() + ((7 - end.getDay()) % 7));
  const start = new Date(end);
  start.setDate(start.getDate() - CALENDAR_WEEKS * 7 + 1);
  const out: CabinetData['calendar'] = [];
  for (const d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    const day = localDay(d);
    const detail = activity[day] ?? null;
    out.push({
      day,
      total: detail
        ? detail.quizzes + detail.cards + detail.atlas + detail.find3d
        : 0,
      detail,
    });
  }
  return out;
}

export async function getCabinetData(): Promise<CabinetData> {
  const [
    topics,
    quizzes,
    questions,
    decks,
    cards,
    atlases,
    models,
    structures,
    terms,
    results,
    history,
    qstats,
    reviews,
    activity,
    atlasResults,
    model3dResults,
    find3d,
  ] = await Promise.all([
    select('topics'),
    select('quizzes'),
    select('questions'),
    select('decks'),
    select('cards'),
    select('atlases'),
    select('models3d'),
    select('structures3d'),
    select('anatomy_terms'),
    progress.getAllQuizResults(),
    progress.getQuizHistory(),
    progress.getQuestionStats(),
    progress.getCardReviews(),
    progress.getActivityDays(),
    progress.getAllAtlasResults(),
    progress.getAllModel3dResults(),
    progress.getFind3dStats(),
  ]);

  const questionCount = new Map<string, number>();
  questions.forEach((q) =>
    questionCount.set(q.quiz_id, (questionCount.get(q.quiz_id) ?? 0) + 1),
  );
  const liveQuizzes = quizzes.filter((q) => questionCount.get(q.id));
  const quizTitle = new Map(liveQuizzes.map((q) => [q.id, q.title]));
  const cardsByDeck = new Map<string, string[]>();
  cards.forEach((c) =>
    cardsByDeck.set(c.deck_id, [...(cardsByDeck.get(c.deck_id) ?? []), c.id]),
  );

  // ---- за темами
  const topicStats: TopicStat[] = [...topics]
    .sort((a, b) => a.position - b.position)
    .map((t) => {
      const tq = liveQuizzes.filter((q) => q.topic_id === t.id);
      const done = tq.map((q) => results[q.id]).filter((r) => r !== undefined);
      const cardIds = decks
        .filter((d) => d.topic_id === t.id)
        .flatMap((d) => cardsByDeck.get(d.id) ?? []);
      const cp = deckProgress(cardIds, reviews);
      const ta = atlases.filter((a) => a.topic_id === t.id);
      const tm = models.filter((m) => m.topic_id === t.id);
      return {
        id: t.id,
        title: t.title,
        quizzes: {
          total: tq.length,
          done: done.length,
          avg: done.length
            ? Math.round(
                done.reduce((s, r) => s + pct(r.correct, r.total), 0) /
                  done.length,
              )
            : null,
        },
        cards: {
          total: cp.total,
          learned: cp.learned,
          learning: cp.learning,
        },
        atlas: {
          total: ta.length,
          done: ta.filter((a) => atlasResults[a.id]).length,
        },
        models3d: {
          total: tm.length,
          done: tm.filter((m) => model3dResults[m.id]).length,
        },
      };
    })
    .filter(
      (t) =>
        t.quizzes.total + t.cards.total + t.atlas.total + t.models3d.total > 0,
    );

  // ---- слабкі місця
  const termById = new Map(terms.map((t) => [t.id, t]));
  const questionById = new Map(questions.map((q) => [q.id, q]));
  const structById = new Map(structures.map((s) => [s.id, s]));
  const modelTitle = new Map(models.map((m) => [m.id, m.title]));
  type Acc = {
    name: string;
    latin: string;
    kind: WeakSpot['kind'];
    right: number;
    wrong: number;
    /** помилки за місцем тренування */
    where: Map<string, { kind: 'quiz' | 'model3d'; id: string; wrong: number }>;
  };
  const acc = new Map<string, Acc>();
  const add = (
    name: string,
    latin: string,
    kind: WeakSpot['kind'],
    right: number,
    wrong: number,
    place: { kind: 'quiz' | 'model3d'; id: string },
  ) => {
    const key = latin.toLowerCase();
    const a = acc.get(key) ?? {
      name,
      latin,
      kind,
      right: 0,
      wrong: 0,
      where: new Map(),
    };
    a.right += right;
    a.wrong += wrong;
    const wkey = `${place.kind}:${place.id}`;
    const w = a.where.get(wkey) ?? { ...place, wrong: 0 };
    w.wrong += wrong;
    a.where.set(wkey, w);
    acc.set(key, a);
  };

  qstats.forEach((s) => {
    const q = questionById.get(s.questionId);
    if (!q || !quizTitle.has(q.quiz_id)) return;
    const t = q.option_terms?.[q.correct_index];
    const ids = t ? (Array.isArray(t) ? t : [t]) : [];
    // питання про одну структуру — інакше незрозуміло, яку саме ви не знаєте
    if (ids.length !== 1) return;
    const term = termById.get(ids[0]);
    if (!term) return;
    add(term.name_uk, term.name_la, term.kind, s.right, s.wrong, {
      kind: 'quiz',
      id: q.quiz_id,
    });
  });
  find3d.forEach((f) => {
    const st = structById.get(f.structureId);
    if (!st || !modelTitle.has(f.modelId)) return;
    add(
      st.name_uk,
      st.name_la,
      st.kind,
      f.firstTry,
      f.withMistakes + f.skipped,
      { kind: 'model3d', id: f.modelId },
    );
  });

  const weak: WeakSpot[] = [...acc.values()]
    .filter((a) => a.wrong > 0)
    .map((a) => {
      const best = [...a.where.values()].sort((x, y) => y.wrong - x.wrong)[0];
      return {
        name: a.name,
        latin: a.latin,
        kind: a.kind,
        wrong: a.wrong,
        total: a.right + a.wrong,
        practice: {
          kind: best.kind,
          id: best.id,
          title:
            (best.kind === 'quiz'
              ? quizTitle.get(best.id)
              : modelTitle.get(best.id)) ?? '',
        },
      };
    })
    .sort(
      (x, y) =>
        y.wrong / y.total - x.wrong / x.total ||
        y.wrong - x.wrong ||
        x.name.localeCompare(y.name, 'uk'),
    )
    .slice(0, 8);

  // ---- серія днів
  const days = Object.keys(activity);
  const today = localDay(new Date());

  // ---- загальні цифри
  const done = liveQuizzes.map((q) => results[q.id]).filter((r) => r !== undefined);
  const allCards = deckProgress(
    decks.flatMap((d) => cardsByDeck.get(d.id) ?? []),
    reviews,
  );
  const openMistakes = qstats.filter(
    (s) => s.last === 'wrong' && quizTitle.has(s.quizId),
  ).length;

  return {
    hasAnyData:
      history.length + Object.keys(reviews).length + find3d.length +
        Object.keys(atlasResults).length >
      0,
    totals: {
      quizzesDone: done.length,
      quizzesTotal: liveQuizzes.length,
      avgPercent: done.length
        ? Math.round(
            done.reduce((s, r) => s + pct(r.correct, r.total), 0) / done.length,
          )
        : null,
      openMistakes,
      cardsLearned: allCards.learned,
      cardsTotal: allCards.total,
      structuresFound: find3d.filter((f) => f.firstTry > 0).length,
    },
    streak: {
      current: streakDays(days),
      best: bestStreak(days),
      activeDays: days.length,
      today: days.includes(today),
    },
    calendar: buildCalendar(activity),
    topics: topicStats,
    weak,
    history: history.map((h) => ({
      ...h,
      title:
        h.quizId === MISTAKES_QUIZ_ID
          ? 'Робота над помилками'
          : (quizTitle.get(h.quizId) ?? 'Тест, якого вже немає'),
      exists: h.quizId === MISTAKES_QUIZ_ID || quizTitle.has(h.quizId),
    })),
  };
}

/** Відкриті помилки, згруповані за тестами — для сторінки «Робота над помилками» */
export async function getMistakesByQuiz(): Promise<
  { quizId: string; title: string; questionIds: string[] }[]
> {
  const [open, quizzes] = await Promise.all([
    progress.getOpenMistakes(),
    select('quizzes'),
  ]);
  const title = new Map(quizzes.map((q) => [q.id, q.title]));
  const groups = new Map<string, string[]>();
  open
    .filter((m) => title.has(m.quizId))
    .forEach((m) =>
      groups.set(m.quizId, [...(groups.get(m.quizId) ?? []), m.questionId]),
    );
  return [...groups].map(([quizId, questionIds]) => ({
    quizId,
    title: title.get(quizId)!,
    questionIds,
  }));
}
