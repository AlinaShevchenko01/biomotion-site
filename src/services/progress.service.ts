/**
 * Прогрес у тестах і флеш-картках.
 * Читає й пише локальне сховище (src/storage), а воно саме обмінюється даними з Supabase,
 * коли той підключений (див. storage/remote.ts). Сторінки про сервер не знають.
 */
import {
  atlasAttempts,
  cardReviews,
  find3dStats,
  model3dAttempts,
  quizAttempts,
  reviewDays,
} from '@/storage/stores';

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

export const progress = {
  async saveAtlasResult(result: AtlasResult): Promise<void> {
    atlasAttempts.put(result.atlasId, result);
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
  async saveQuizResult(result: QuizResult): Promise<void> {
    quizAttempts.put(result.quizId, result);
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
  },
  async getCardReviews(): Promise<Record<string, CardReview>> {
    return cardReviews.all();
  },
  /** Дні (РРРР-ММ-ДД), коли повторювались картки */
  async getReviewDays(): Promise<string[]> {
    return Object.keys(reviewDays.all()).sort();
  },
};
