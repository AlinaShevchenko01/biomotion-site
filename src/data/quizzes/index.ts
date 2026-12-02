/**
 * Реєстр квізів — збирається автоматично.
 *
 * Щоб додати квіз, створіть папку src/data/quizzes/<id>/ з двома файлами:
 *   meta.ts  — export const meta: QuizMeta   (назва, тема, рівень, іконка…)
 *   quiz.ts  — export const quiz: Quiz        ({ ...meta, questions: [...] })
 * і (за потреби) папкою images/. Більше нічого міняти не треба:
 * квіз сам з'явиться на сторінці «Квізи».
 *
 * Мета-дані всіх квізів легкі й вантажаться одразу, а питання — окремим файлом,
 * лише коли квіз відкривають.
 */
import type { Quiz, QuizMeta } from './types';

const metaModules = import.meta.glob<QuizMeta>('./*/meta.ts', {
  eager: true,
  import: 'meta',
});
const quizModules = import.meta.glob<Quiz>('./*/quiz.ts', { import: 'quiz' });

const folderOf = (path: string) => path.split('/')[1];

/** Усі квізи, нові першими */
export const quizCatalog: QuizMeta[] = Object.entries(metaModules)
  .map(([path, meta]) => {
    if (import.meta.env.DEV && meta.id !== folderOf(path)) {
      console.warn(
        `[quizzes] id «${meta.id}» не збігається з назвою папки «${folderOf(path)}»`,
      );
    }
    return meta;
  })
  .sort(
    (a, b) =>
      b.addedAt.localeCompare(a.addedAt) ||
      a.title.localeCompare(b.title, 'uk'),
  );

const loaders: Record<string, () => Promise<Quiz>> = Object.fromEntries(
  Object.entries(quizModules).map(([path, load]) => [folderOf(path), load]),
);

export function loadQuiz(id: string): Promise<Quiz> | null {
  return loaders[id]?.() ?? null;
}

export * from './types';
