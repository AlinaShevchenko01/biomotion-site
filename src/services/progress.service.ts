/**
 * Прогрес користувача: тести, помилки, флеш-картки, атлас, 3D, дні активності.
 * Єдиний вхід до даних користувача для сторінок. Читає й пише локальне сховище (src/storage,
 * схема — у storage/stores.ts), а воно саме обмінюється даними з Supabase,
 * коли той підключений (див. storage/remote.ts). Сторінки про сервер не знають.
 */
import {
  activityDays,
  allStores,
  atlasAttempts,
  cardReviews,
  find3dStats,
  model3dAttempts,
  questionStats,
  quizAttempts,
  quizHistory,
  reviewDays,
} from '@/storage/stores';
import { localDay, SCHEMA_VERSION } from '@/storage/migrations';
import type { StoredRecord } from '@/storage/local-store';

export type CardRating = 1 | 2 | 3; // пропустити / сумніваюсь / знаю

export interface QuizResult {
  quizId: string;
  correct: number;
  total: number;
  /** id питань, де була помилка — для «Роботи над помилками» */
  mistakes: string[];
  finishedAt: string;
}

/** Результат проходження атласу */
export interface AtlasResult {
  atlasId: string;
  correct: number;
  total: number;
  finishedAt: string;
}

/** Як знайдено структуру в «Знайди м'яз»: з першої спроби, з помилками чи пропущено */
export type Find3dOutcome = 'ok' | 'hard' | 'no';

/** Статистика по одній структурі в одній 3D-моделі (накопичується за всі спроби) */
export interface Find3dStat {
  modelId: string;
  structureId: string;
  firstTry: number;
  withMistakes: number;
  skipped: number;
  last: Find3dOutcome;
  updatedAt: string;
}

/** Підсумок останнього проходження «Знайди м'яз» у моделі */
export interface Model3dResult {
  modelId: string;
  firstTry: number;
  withMistakes: number;
  skipped: number;
  total: number;
  finishedAt: string;
}

export interface CardReview {
  rating: CardRating;
  reviewedAt: string;
}

/** Одне проходження тесту в історії. quizId = 'mistakes' — «Робота над помилками» */
export interface QuizHistoryEntry {
  quizId: string;
  correct: number;
  total: number;
  finishedAt: string;
}

/** Як користувач відповідав на одне питання за весь час */
export interface QuestionStat {
  questionId: string;
  quizId: string;
  right: number;
  wrong: number;
  /** Остання відповідь. 'wrong' — питання чекає в «Роботі над помилками» */
  last: 'right' | 'wrong';
  lastAt: string;
  lastWrongAt?: string;
}

/** Скільки чого зроблено за день */
export interface ActivityDay {
  quizzes: number;
  cards: number;
  atlas: number;
  find3d: number;
}

/** Відповідь на питання в тесті (для статистики питань) */
export interface QuestionAnswer {
  questionId: string;
  quizId: string;
  ok: boolean;
}

/** id «тесту» з усіх питань, де остання відповідь була помилковою */
export const MISTAKES_QUIZ_ID = 'mistakes';

/** Файл резервної копії */
export interface ProgressBackup {
  app: 'biomotion';
  schemaVersion: number;
  exportedAt: string;
  stores: Record<string, StoredRecord<unknown>[]>;
}

function markActive(kind: keyof ActivityDay, at = new Date()): void {
  const day = localDay(at);
  const prev = activityDays.get(day) ?? {
    quizzes: 0,
    cards: 0,
    atlas: 0,
    find3d: 0,
  };
  activityDays.put(day, { ...prev, [kind]: prev[kind] + 1 });
}

export const progress = {
  async saveAtlasResult(result: AtlasResult): Promise<void> {
    atlasAttempts.put(result.atlasId, result);
    markActive('atlas');
  },
  async getAllAtlasResults(): Promise<Record<string, AtlasResult>> {
    return atlasAttempts.all();
  },
  /** Записує відповідь в «Знайди м'яз» одразу — статистика не губиться, навіть якщо не дійти до кінця */
  async saveFind3dAnswer(
    modelId: string,
    structureId: string,
    outcome: Find3dOutcome,
  ): Promise<void> {
    const key = `${modelId}:${structureId}`;
    const prev = find3dStats.get(key);
    find3dStats.put(key, {
      modelId,
      structureId,
      firstTry: (prev?.firstTry ?? 0) + (outcome === 'ok' ? 1 : 0),
      withMistakes: (prev?.withMistakes ?? 0) + (outcome === 'hard' ? 1 : 0),
      skipped: (prev?.skipped ?? 0) + (outcome === 'no' ? 1 : 0),
      last: outcome,
      updatedAt: new Date().toISOString(),
    });
    markActive('find3d');
  },
  async getFind3dStats(modelId?: string): Promise<Find3dStat[]> {
    const all = Object.values(find3dStats.all());
    return modelId ? all.filter((s) => s.modelId === modelId) : all;
  },
  async saveModel3dResult(result: Model3dResult): Promise<void> {
    model3dAttempts.put(result.modelId, result);
  },
  async getAllModel3dResults(): Promise<Record<string, Model3dResult>> {
    return model3dAttempts.all();
  },
  /**
   * Завершений тест: останній результат, запис в історії, статистика кожного питання і день активності.
   * Для «Роботи над помилками» (quizId = MISTAKES_QUIZ_ID) останній результат не пишеться —
   * лише історія і статистика питань (правильна відповідь закриває помилку).
   * Те саме для неповного проходження (opts.partial).
   */
  async finishQuiz(
    result: QuizResult,
    answers: QuestionAnswer[],
    opts: { partial?: boolean } = {},
  ): Promise<void> {
    // partial — пройдено лише частину тесту (режим «Лише нові»): останній повний результат не перезаписуємо
    if (result.quizId !== MISTAKES_QUIZ_ID && !opts.partial)
      quizAttempts.put(result.quizId, result);
    quizHistory.put(`${result.quizId}@${result.finishedAt}`, {
      quizId: result.quizId,
      correct: result.correct,
      total: result.total,
      finishedAt: result.finishedAt,
    });
    answers.forEach((a) => {
      const prev = questionStats.get(a.questionId);
      questionStats.put(a.questionId, {
        questionId: a.questionId,
        quizId: a.quizId,
        right: (prev?.right ?? 0) + (a.ok ? 1 : 0),
        wrong: (prev?.wrong ?? 0) + (a.ok ? 0 : 1),
        last: a.ok ? 'right' : 'wrong',
        lastAt: result.finishedAt,
        lastWrongAt: a.ok ? prev?.lastWrongAt : result.finishedAt,
      });
    });
    markActive('quizzes', new Date(result.finishedAt));
  },
  async getQuizHistory(): Promise<QuizHistoryEntry[]> {
    return Object.values(quizHistory.all()).sort((a, b) =>
      b.finishedAt.localeCompare(a.finishedAt),
    );
  },
  async getQuestionStats(): Promise<QuestionStat[]> {
    return Object.values(questionStats.all());
  },
  /** Питання, де остання відповідь була помилковою, — нові помилки першими */
  async getOpenMistakes(): Promise<QuestionStat[]> {
    return Object.values(questionStats.all())
      .filter((s) => s.last === 'wrong')
      .sort((a, b) => b.lastAt.localeCompare(a.lastAt));
  },
  /** Дні з навчанням: { 'РРРР-ММ-ДД': що зроблено } */
  async getActivityDays(): Promise<Record<string, ActivityDay>> {
    return activityDays.all();
  },
  async getQuizResult(quizId: string): Promise<QuizResult | null> {
    return quizAttempts.get(quizId) ?? null;
  },
  async getAllQuizResults(): Promise<Record<string, QuizResult>> {
    return quizAttempts.all();
  },
  async saveCardRating(cardId: string, rating: CardRating): Promise<void> {
    const now = new Date();
    cardReviews.put(cardId, { rating, reviewedAt: now.toISOString() });
    const day = now.toLocaleDateString('sv'); // РРРР-ММ-ДД за місцевим часом
    if (!reviewDays.get(day)) reviewDays.put(day, true);
    markActive('cards', now);
  },
  async getCardReviews(): Promise<Record<string, CardReview>> {
    return cardReviews.all();
  },
  /** Дні (РРРР-ММ-ДД), коли повторювались картки */
  async getReviewDays(): Promise<string[]> {
    return Object.keys(reviewDays.all()).sort();
  },

  /** Усі дані користувача одним файлом (резервна копія або перенесення в інший браузер) */
  exportBackup(): ProgressBackup {
    return {
      app: 'biomotion',
      schemaVersion: SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      stores: Object.fromEntries(allStores.map((s) => [s.name, s.records()])),
    };
  },
  /** Додати дані з резервної копії: нічого не стирається, при збігу лишається новіший запис */
  importBackup(raw: unknown): number {
    const b = raw as Partial<ProgressBackup> | null;
    if (!b || b.app !== 'biomotion' || typeof b.stores !== 'object' || !b.stores)
      throw new Error('Це не файл прогресу BioMotion');
    if ((b.schemaVersion ?? 0) > SCHEMA_VERSION)
      throw new Error('Файл з новішої версії сайту — оновіть сторінку');
    return allStores.reduce((n, s) => {
      const list = b.stores![s.name];
      return n + (Array.isArray(list) ? s.importRecords(list as never) : 0);
    }, 0);
  },
};
