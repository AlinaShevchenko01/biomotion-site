import { get3dStats } from '@/services/anatomy3d.service';
import { getSourceStats, listArticles } from '@/services/article.service';
import { listAtlases } from '@/services/atlas.service';
import { listDecks } from '@/services/deck.service';
import { listQuizzes } from '@/services/quiz.service';
import { pluralUk } from '@/utils/plural-uk';
import { qs } from '@/utils/qs';

type Forms = [string, string, string];

/** Цифри про сайт і кількість матеріалів у кожному розділі — рахуються з бази, нічого не вписано вручну */
export async function initAboutFacts(): Promise<void> {
  const [articles, quizzes, decks, atlases, sources, model3d] =
    await Promise.all([
      listArticles(),
      listQuizzes(),
      listDecks(),
      listAtlases(),
      getSourceStats(),
      get3dStats(),
    ]);
  const questions = quizzes.reduce((s, q) => s + q.questionCount, 0);
  const cards = decks.reduce((s, d) => s + d.cardCount, 0);
  const targets = atlases.reduce((s, a) => s + a.targetCount, 0);

  const facts: Record<string, [number, Forms]> = {
    articles: [articles.length, ['стаття', 'статті', 'статей']],
    sources: [
      sources.total,
      ['наукове джерело', 'наукові джерела', 'наукових джерел'],
    ],
    synthesis: [
      sources.synthesis,
      [
        'метааналіз чи систематичний огляд',
        'метааналізи й систематичні огляди',
        'метааналізів і систематичних оглядів',
      ],
    ],
    questions: [
      questions,
      ['питання в тестах', 'питання в тестах', 'питань у тестах'],
    ],
  };
  for (const [key, [n, forms]] of Object.entries(facts)) {
    qs(`[data-fact="${key}"]`)!.textContent = String(n);
    qs(`[data-fact-label="${key}"]`)!.textContent = pluralUk(n, forms);
  }
  qs('.about-facts')!.removeAttribute('aria-busy');

  const counts: Record<string, string> = {
    articles: `${articles.length} ${pluralUk(articles.length, ['стаття', 'статті', 'статей'])}`,
    quizzes: `${quizzes.length} ${pluralUk(quizzes.length, ['тест', 'тести', 'тестів'])} · ${questions} ${pluralUk(questions, ['питання', 'питання', 'питань'])}`,
    decks: `${decks.length} ${pluralUk(decks.length, ['колода', 'колоди', 'колод'])} · ${cards} ${pluralUk(cards, ['картка', 'картки', 'карток'])}`,
    models3d: `${model3d.models} ${pluralUk(model3d.models, ['модель', 'моделі', 'моделей'])} · ${model3d.muscles} ${pluralUk(model3d.muscles, ['м’яз', 'м’язи', 'м’язів'])}`,
    atlases: `${atlases.length} ${pluralUk(atlases.length, ['вправа', 'вправи', 'вправ'])} · ${targets} ${pluralUk(targets, ['структура', 'структури', 'структур'])}`,
  };
  for (const [key, text] of Object.entries(counts))
    qs(`[data-format="${key}"]`)!.textContent = text;
}
