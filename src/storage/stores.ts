/**
 * Сховища даних користувача. Назва = назва таблиці в Supabase.
 * Нове сховище: createStore + registerStore тут — і воно саме синхронізуватиметься.
 */
import type {
  AtlasResult,
  CardReview,
  Find3dStat,
  Model3dResult,
  QuizResult,
} from '@/services/progress.service';
import { storage } from '@/utils/storage';
import { createStore } from './local-store';
import { registerStore } from './sync';

export const quizAttempts = registerStore(
  createStore<QuizResult>('quiz_attempts'),
);
export const cardReviews = registerStore(
  createStore<CardReview>('card_reviews'),
);
export const atlasAttempts = registerStore(
  createStore<AtlasResult>('atlas_attempts'),
);
/** «Знайди м'яз» у 3D: підсумок останнього проходження кожної моделі */
export const model3dAttempts = registerStore(
  createStore<Model3dResult>('model3d_attempts'),
);
/** «Знайди м'яз» у 3D: статистика по кожній структурі (id = <модель>:<структура>) */
export const find3dStats = registerStore(
  createStore<Find3dStat>('find3d_stats'),
);
/** Дні з повтореннями (id = РРРР-ММ-ДД) — для серії днів поспіль */
export const reviewDays = registerStore(createStore<true>('review_days'));

// перенесення прогресу зі старого формату (до появи сховища), один раз
function migrate<T>(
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
  try {
    localStorage.removeItem(oldKey);
  } catch {
    /* приватний режим */
  }
}
migrate<QuizResult>('bm-quiz-results', quizAttempts.put, (r) =>
  Object.entries(r as Record<string, QuizResult>),
);
migrate<CardReview>('bm-card-reviews', cardReviews.put, (r) =>
  Object.entries(r as Record<string, CardReview>),
);
migrate<true>('bm-review-days', reviewDays.put, (r) =>
  (r as string[]).map((d) => [d, true]),
);
