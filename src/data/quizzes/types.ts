/**
 * Формат даних квізу. Повторює майбутні таблиці Supabase:
 *   quizzes   (id, title, description, category, level, minutes, icon, added_at)
 *   questions (id, quiz_id, position, text, image, image_alt, options, correct_index, explanation)
 */
export type Category = 'legs' | 'arms' | 'mech';
export type Level = 'b' | 'm' | 'a';

/** Іконка картки: силует з підсвіченими точками [x, y, радіус] або схема (SVG path, 24×24) */
export type QuizIcon =
  | { kind: 'body'; points: [number, number, number][] }
  | { kind: 'mech'; path: string };

/** Коротка інформація про квіз для переліку (без питань — вони вантажаться лише при відкритті) */
export interface QuizMeta {
  /** Має збігатися з назвою папки квізу */
  id: string;
  title: string;
  description: string;
  category: Category;
  level: Level;
  /** Кількість питань */
  questionCount: number;
  minutes: number;
  icon: QuizIcon;
  /** Дата додавання (РРРР-ММ-ДД). Нові квізи показуються першими */
  addedAt: string;
}

export interface QuizQuestion {
  id: string;
  text: string;
  /** URL картинки (зараз — файл у папці квізу, пізніше — Supabase Storage) */
  image?: string;
  imageAlt?: string;
  options: string[];
  /** Номер правильної відповіді в options, з нуля */
  correctIndex: number;
  /** Коротке пояснення, яке показується після відповіді */
  explanation: string;
}

export interface Quiz extends QuizMeta {
  questions: QuizQuestion[];
}

export const CATEGORY_LABELS: Record<Category, string> = {
  legs: 'Анатомія ніг',
  arms: 'Анатомія рук',
  mech: 'Механіка руху',
};

export const LEVEL_LABELS: Record<Level, string> = {
  b: 'Базовий',
  m: 'Середній',
  a: 'Поглиблений',
};
