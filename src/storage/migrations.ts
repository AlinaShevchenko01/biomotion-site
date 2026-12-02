/**
 * Версії формату даних у браузері. Номер поточної версії лежить у localStorage ('bm-schema-version').
 * При відкритті сайту виконуються всі кроки, новіші за збережену версію, по черзі — і версія піднімається.
 * Кожен крок має бути безпечним для повторного запуску (якщо вкладку закрили посередині).
 *
 * Сервер (Supabase) отримує вже перетворені записи, тож на ньому міграції не потрібні,
 * поки змінюється лише вміст data. Нова таблиця = нове сховище в stores.ts.
 */
import type {
  ActivityDay,
  AtlasResult,
  CardReview,
  Find3dStat,
  Model3dResult,
  QuestionStat,
  QuizHistoryEntry,
  QuizResult,
} from '@/services/progress.service';
import { storage } from '@/utils/storage';
import type { LocalStore } from './local-store';

export const SCHEMA_VERSION = 2;
const VERSION_KEY = 'bm-schema-version';

export interface Stores {
  quizAttempts: LocalStore<QuizResult>;
  quizHistory: LocalStore<QuizHistoryEntry>;
  questionStats: LocalStore<QuestionStat>;
  cardReviews: LocalStore<CardReview>;
  reviewDays: LocalStore<true>;
  activityDays: LocalStore<ActivityDay>;
  atlasAttempts: LocalStore<AtlasResult>;
  model3dAttempts: LocalStore<Model3dResult>;
  find3dStats: LocalStore<Find3dStat>;
}

/** РРРР-ММ-ДД за місцевим часом */
export const localDay = (iso: string | Date): string =>
  new Date(iso).toLocaleDateString('sv');

const emptyDay = (): ActivityDay => ({
  quizzes: 0,
  cards: 0,
  atlas: 0,
  find3d: 0,
});

/** Крок N переводить дані з версії N-1 у версію N */
const steps: Record<number, (s: Stores) => void> = {
  // 1: прогрес зі старих ключів (до появи сховищ) переїжджає у сховища
  1(s) {
    legacy<QuizResult>('bm-quiz-results', s.quizAttempts.put, (r) =>
      Object.entries(r as Record<string, QuizResult>),
    );
    legacy<CardReview>('bm-card-reviews', s.cardReviews.put, (r) =>
      Object.entries(r as Record<string, CardReview>),
    );
    legacy<true>('bm-review-days', s.reviewDays.put, (r) =>
      (r as string[]).map((d) => [d, true]),
    );
  },

  // 2: кабінет — історія тестів, статистика питань і дні активності з того, що вже збережено
  2(s) {
    const results = Object.values(s.quizAttempts.all());

    results.forEach((r) => {
      const id = `${r.quizId}@${r.finishedAt}`;
      if (!s.quizHistory.get(id))
        s.quizHistory.put(id, {
          quizId: r.quizId,
          correct: r.correct,
          total: r.total,
          finishedAt: r.finishedAt,
        });
      r.mistakes.forEach((qid) => {
        if (s.questionStats.get(qid)) return;
        s.questionStats.put(qid, {
          questionId: qid,
          quizId: r.quizId,
          right: 0,
          wrong: 1,
          last: 'wrong',
          lastAt: r.finishedAt,
          lastWrongAt: r.finishedAt,
        });
      });
    });

    const days: Record<string, ActivityDay> = {};
    const add = (iso: string, kind: keyof ActivityDay) => {
      const d = (days[localDay(iso)] ??= emptyDay());
      d[kind]++;
    };
    results.forEach((r) => add(r.finishedAt, 'quizzes'));
    Object.values(s.cardReviews.all()).forEach((r) =>
      add(r.reviewedAt, 'cards'),
    );
    Object.keys(s.reviewDays.all()).forEach(
      (d) => (days[d] ??= { ...emptyDay(), cards: 1 }),
    );
    Object.values(s.atlasAttempts.all()).forEach((r) =>
      add(r.finishedAt, 'atlas'),
    );
    Object.values(s.find3dStats.all()).forEach((r) =>
      add(r.updatedAt, 'find3d'),
    );
    Object.entries(days).forEach(([day, data]) => {
      if (!s.activityDays.get(day)) s.activityDays.put(day, data);
    });
  },
};

export function runMigrations(stores: Stores): void {
  const from = Number(storage.get(VERSION_KEY) ?? 0) || 0;
  for (let v = from + 1; v <= SCHEMA_VERSION; v++) {
    try {
      steps[v]?.(stores);
    } catch (err) {
      // дані не губимо: крок повториться при наступному відкритті
      console.warn(`[storage] міграція до версії ${v} не вдалася`, err);
      return;
    }
    storage.set(VERSION_KEY, String(v));
  }
}

/** Перенести старий ключ localStorage у сховище і видалити його */
function legacy<T>(
  oldKey: string,
  put: (id: string, v: T) => void,
  toEntries: (raw: unknown) => [string, T][],
) {
  const raw = storage.get(oldKey);
  if (!raw) return;
  try {
    toEntries(JSON.parse(raw)).forEach(([id, v]) => put(id, v));
  } catch {
    /* пошкоджені старі дані просто пропускаємо */
  }
  storage.remove(oldKey);
}
