import { initLayout } from '@/core/layout';
import { getMistakesByQuiz } from '@/services/cabinet.service';
import { getQuiz } from '@/services/quiz.service';
import { progress } from '@/services/progress.service';
import type { Quiz } from '@/services/content.types';
import {
  getTermLang,
  termOptionHtml,
  termTextHtml,
} from '@/features/term-lang/term-lang';
import { escapeHtml } from '@/utils/escape-html';
import { pluralUk } from '@/utils/plural-uk';
import { qs } from '@/utils/qs';
import { pageUrl } from '@/utils/url';

initLayout();

const mistakesUrl = (quizId?: string) =>
  pageUrl(
    `/quiz/?id=mistakes${quizId ? `&quiz=${encodeURIComponent(quizId)}` : ''}`,
  );

async function render(): Promise<void> {
  const [groups, stats] = await Promise.all([
    getMistakesByQuiz(),
    progress.getOpenMistakes(),
  ]);
  const quizzes = new Map(
    (await Promise.all(groups.map((g) => getQuiz(g.quizId))))
      .filter((q): q is Quiz => q !== null)
      .map((q) => [q.id, q]),
  );
  const statOf = new Map(stats.map((s) => [s.questionId, s]));
  const lang = getTermLang();

  let total = 0;
  const html = groups
    .map((g) => {
      const quiz = quizzes.get(g.quizId);
      if (!quiz) return '';
      const questions = g.questionIds
        .map((id) => quiz.questions.find((q) => q.id === id))
        .filter((q) => q !== undefined);
      if (!questions.length) return '';
      total += questions.length;
      const items = questions
        .map((q) => {
          const s = statOf.get(q.id);
          const when = s?.lastWrongAt
            ? new Date(s.lastWrongAt).toLocaleDateString('uk-UA', {
                day: 'numeric',
                month: 'long',
              })
            : '';
          const meta = s
            ? `<small class="mis-meta">Помилок: ${s.wrong}${s.right ? ` · правильно: ${s.right}` : ''}${when ? ` · востаннє ${when}` : ''}</small>`
            : '';
          const credit = q.imageCredit
            ? `<small class="mis-credit">Зображення: ${escapeHtml(q.imageCredit)}</small>`
            : '';
          return `
          <li class="mistake${q.image ? '' : ' no-media'}">
            ${q.image ? `<img src="${q.image}" alt="${escapeHtml(q.imageAlt ?? '')}" loading="lazy" decoding="async" />` : ''}
            <div>
              <h3>${termTextHtml(q.text, quiz.terms, lang)}</h3>
              <div class="mistake__right">✓ Правильно: ${termOptionHtml(q.options[q.correctIndex], q.optionTerms[q.correctIndex], quiz.terms, lang)}</div>
              <p>${escapeHtml(q.explanation)}</p>
              ${meta}
              ${credit}
            </div>
          </li>`;
        })
        .join('');
      return `
      <section class="mis-group">
        <div class="mis-group__head">
          <h2>${escapeHtml(quiz.title)} <span>${questions.length}</span></h2>
          <a class="btn btn--outline btn--sm" href="${mistakesUrl(quiz.id)}">Пройти лише ці →</a>
        </div>
        <ol class="mis-list">${items}</ol>
      </section>`;
    })
    .join('');

  qs('[data-mis-loading]')!.hidden = true;
  qs('[data-mis-groups]')!.innerHTML = html;
  qs('[data-mis-empty]')!.hidden = total > 0;
  qs('[data-mis-cta]')!.hidden = total === 0;
  qs('[data-mis-count]')!.textContent = String(total);
  qs('[data-mis-count-label]')!.textContent = pluralUk(total, [
    'питання чекає',
    'питання чекають',
    'питань чекають',
  ]);
  qs<HTMLAnchorElement>('[data-mis-start]')!.href = mistakesUrl();
}

void render();
