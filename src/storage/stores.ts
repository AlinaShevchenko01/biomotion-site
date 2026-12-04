/**
 * Сховища даних користувача — єдине місце, де визначено, що зберігається в браузері.
 * Назва сховища = назва таблиці в Supabase (див. remote.ts), ключ у localStorage = 'bm-store:<назва>'.
 * Сторінки сюди не ходять: вони читають і пишуть через services/progress.service.ts.
 *
 * Схема (версія SCHEMA_VERSION):
 *   quiz_attempts     id = quizId              QuizResult       — останній результат кожного тесту
 *   quiz_history      id = quizId@finishedAt   QuizHistoryEntry — усі проходження (лише додаються)
 *   question_stats    id = questionId          QuestionStat     — як відповідали на питання; відкриті помилки
 *   card_reviews      id = cardId              CardReview       — остання оцінка картки
 *   review_days       id = РРРР-ММ-ДД          true             — дні з повтореннями карток
 *   activity_days     id = РРРР-ММ-ДД          ActivityDay      — дні з будь-яким навчанням (серія в кабінеті)
 *   atlas_attempts    id = atlasId             AtlasResult
 *   model3d_attempts  id = modelId             Model3dResult
 *   find3d_stats      id = modelId:structureId Find3dStat
 *   workout_log       id = w-…                 Workout          — журнал тренувань (видалене = deleted: true)
 *
 * Нове сховище: createStore + registerStore тут — і воно саме синхронізуватиметься.
 * Змінили формат даних — підніміть SCHEMA_VERSION і допишіть крок у migrations.ts.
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
import type { Workout } from '@/services/journal.service';
import { createStore } from './local-store';
import { runMigrations } from './migrations';
import { registerStore } from './sync';

export const quizAttempts = registerStore(
  createStore<QuizResult>('quiz_attempts'),
);
export const quizHistory = registerStore(
  createStore<QuizHistoryEntry>('quiz_history'),
);
export const questionStats = registerStore(
  createStore<QuestionStat>('question_stats'),
);
export const cardReviews = registerStore(
  createStore<CardReview>('card_reviews'),
);
/** Дні з повтореннями (id = РРРР-ММ-ДД) — для серії днів поспіль у флеш-картках */
export const reviewDays = registerStore(createStore<true>('review_days'));
/** Дні з будь-яким навчанням: тести, картки, атлас, 3D (id = РРРР-ММ-ДД) */
export const activityDays = registerStore(
  createStore<ActivityDay>('activity_days'),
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

/** Журнал тренувань (/journal/), див. services/journal.service.ts */
export const workoutLog = registerStore(createStore<Workout>('workout_log'));

/** Усі сховища з даними користувача — для резервної копії */
export const allStores = [
  quizAttempts,
  quizHistory,
  questionStats,
  cardReviews,
  reviewDays,
  activityDays,
  atlasAttempts,
  model3dAttempts,
  find3dStats,
  workoutLog,
];

runMigrations({
  quizAttempts,
  quizHistory,
  questionStats,
  cardReviews,
  reviewDays,
  activityDays,
  atlasAttempts,
  model3dAttempts,
  find3dStats,
});
