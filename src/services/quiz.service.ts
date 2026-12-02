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
import type { AnatomyTerm, Quiz, QuizMeta } from './content.types';
import { termIdsInText } from '@/features/term-lang/term-markup';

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
  const optionTerms = (q: (typeof sorted)[number]) =>
    q.options.map((_, i) => {
      const t = q.option_terms?.[i];
      return t ? (Array.isArray(t) ? t : [t]) : [];
    });

  return {
    ...toMeta(row, sorted.length),
    terms: await termsFor(
      sorted.flatMap((q) => [
        ...termIdsInText(q.text),
        ...optionTerms(q).flat(),
      ]),
    ),
    questions: await Promise.all(
      sorted.map(async (q) => ({
        id: q.id,
        text: q.text,
        image: await fileUrl('quiz-images', q.image),
        imageAlt: q.image_alt,
        imageCredit: q.image_credit,
        options: q.options,
        optionTerms: optionTerms(q),
        correctIndex: q.correct_index,
        explanation: q.explanation,
      })),
    ),
  };
}

/** Терміни зі спільного словника, потрібні тесту.
 * Supabase: from('anatomy_terms').select('id, name_uk, name_la, name_en').in('id', ids) */
async function termsFor(ids: string[]): Promise<Record<string, AnatomyTerm>> {
  if (!ids.length) return {};
  const wanted = new Set(ids);
  const rows = (await select('anatomy_terms')).filter((t) => wanted.has(t.id));
  if (import.meta.env.DEV) {
    const known = new Set(rows.map((t) => t.id));
    const missing = [...wanted].filter((id) => !known.has(id));
    if (missing.length)
      console.warn(`[quiz] Немає в anatomy_terms: ${missing.join(', ')}`);
  }
  return Object.fromEntries(
    rows.map((t) => [
      t.id,
      { id: t.id, uk: t.name_uk, la: t.name_la, en: t.name_en },
    ]),
  );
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

/**
 * «Робота над помилками»: один тест з питань різних тестів.
 * refs — питання з відкритими помилками (у потрібному порядку); quizOf — з якого тесту кожне питання.
 * Supabase: from('questions').select('*').in('id', ids)
 */
export async function getMistakesQuiz(
  refs: { questionId: string; quizId: string }[],
): Promise<{ quiz: Quiz; quizOf: Record<string, string> } | null> {
  const quizIds = [...new Set(refs.map((r) => r.quizId))];
  const quizzes = (await Promise.all(quizIds.map(getQuiz))).filter(
    (q): q is Quiz => q !== null,
  );
  const byId = new Map(
    quizzes.flatMap((q) => q.questions.map((qq) => [qq.id, { q, qq }] as const)),
  );
  const picked = refs
    .map((r) => byId.get(r.questionId))
    .filter((x) => x !== undefined);
  if (!picked.length) return null;

  return {
    quiz: {
      ...picked[0].q,
      id: 'mistakes',
      title: 'Робота над помилками',
      description: 'Питання з різних тестів, де ваша остання відповідь була помилковою.',
      articleId: undefined,
      guideId: undefined,
      questionCount: picked.length,
      minutes: Math.max(1, Math.ceil(picked.length * MINUTES_PER_QUESTION)),
      terms: Object.assign({}, ...quizzes.map((q) => q.terms)),
      questions: picked.map((p) => p.qq),
    },
    quizOf: Object.fromEntries(picked.map((p) => [p.qq.id, p.q.id])),
  };
}
