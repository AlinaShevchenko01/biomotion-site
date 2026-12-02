/**
 * Тести. Сторінки отримують дані лише звідси.
 * Supabase: from('quizzes').select('*, questions(count)') і from('questions').select('*').eq('quiz_id', id).order('position')
 */
import type { QuizRow } from '@/db/schema';
import { fileUrl, select } from '@/db/client';
import {
  groupBy,
  newestFirst,
  toCatalogItem,
  withCover,
} from './catalog.mapper';
import type { Quiz, QuizMeta } from './content.types';

/** Скільки хвилин закладаємо на одне питання */
const MINUTES_PER_QUESTION = 0.5;

const toMeta = (row: QuizRow, questionCount: number): QuizMeta => ({
  ...toCatalogItem(row),
  articleId: row.article_id,
  guideId: row.guide_id,
  questionCount,
  minutes: Math.max(1, Math.ceil(questionCount * MINUTES_PER_QUESTION)),
});

export async function listQuizzes(): Promise<QuizMeta[]> {
  const [quizzes, questions] = await Promise.all([
    select('quizzes'),
    select('questions'),
  ]);
  const byQuiz = groupBy(questions, 'quiz_id');
  const metas = await Promise.all(
    quizzes.map((q) => withCover(toMeta(q, byQuiz.get(q.id)?.length ?? 0), q)),
  );
  return metas
    .filter((q) => q.questionCount > 0) // тест без питань не показуємо
    .sort(newestFirst);
}

export async function getQuiz(id: string): Promise<Quiz | null> {
  const [[row], questions] = await Promise.all([
    select('quizzes', { id }),
    select('questions', { quiz_id: id }),
  ]);
  if (!row || questions.length === 0) return null;

  const sorted = [...questions].sort((a, b) => a.position - b.position);
  return {
    ...toMeta(row, sorted.length),
    questions: await Promise.all(
      sorted.map(async (q) => ({
        id: q.id,
        text: q.text,
        image: await fileUrl('quiz-images', q.image),
        imageAlt: q.image_alt,
        imageCredit: q.image_credit,
        options: q.options,
        correctIndex: q.correct_index,
        explanation: q.explanation,
      })),
    ),
  };
}

/** Тест до статті — для кнопки «Перевір себе» наприкінці статті.
 * Supabase: from('quizzes').select('*, questions(count)').eq('article_id', articleId).maybeSingle() */
export async function getArticleQuiz(
  articleId: string,
): Promise<QuizMeta | null> {
  const [row] = await select('quizzes', { article_id: articleId });
  if (!row) return null;
  const questions = await select('questions', { quiz_id: row.id });
  return questions.length ? toMeta(row, questions.length) : null;
}
