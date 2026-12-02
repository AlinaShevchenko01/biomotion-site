import type { Exercise, MuscleRole, Topic } from '@/services/content.types';
import {
  LEVEL_LABELS,
  MUSCLE_ROLE_LABELS,
} from '@/services/content.types';
import {
  block,
  rich,
  sourcesHtml,
} from '@/components/article-blocks/article-blocks';
import { escapeHtml } from '@/utils/escape-html';
import { formatDateUk } from '@/utils/format-date-uk';
import { qs } from '@/utils/qs';
import { setItemTitle } from '@/utils/query-param';

const ROLES: MuscleRole[] = ['target', 'synergist', 'stabilizer'];

export function renderExercise(e: Exercise, topic?: Topic): void {
  const root = qs('[data-post]')!;
  const set = (attr: string, html: string) =>
    (qs(`[data-${attr}]`, root)!.innerHTML = html);

  setItemTitle(`${e.title} — BioMotion`);
  qs('meta[name="description"]')?.setAttribute('content', e.description);

  set('post-crumb', escapeHtml(e.title));
  set('post-topic', escapeHtml(topic?.title ?? ''));
  set('post-title', escapeHtml(e.title));
  set('post-lead', escapeHtml(e.lead));
  set(
    'post-meta',
    [
      `Обладнання: ${e.equipment.toLowerCase()}`,
      `Рівень: ${LEVEL_LABELS[e.level].toLowerCase()}`,
      e.reviewedAt ? `Факти перевірено ${formatDateUk(e.reviewedAt)}` : '',
    ]
      .filter(Boolean)
      .map((m) => `<li>${escapeHtml(m)}</li>`)
      .join(''),
  );

  // М'язи: три колонки за ролями
  set(
    'ex-muscles',
    ROLES.map((role) => {
      const list = e.muscles.filter((m) => m.role === role);
      if (!list.length) return '';
      const label = MUSCLE_ROLE_LABELS[role];
      return `<section class="ex-role ex-role--${role}">
        <h3>${label.title}<small>${label.hint}</small></h3>
        <ul>${list
          .map(
            (m) => `<li>
              <b>${escapeHtml(m.nameUk)}</b>
              <i lang="la">${escapeHtml(m.nameLa)}</i>
              <span>${rich(m.note)}</span>
              ${m.model3dHref ? `<a class="ex-3d" href="${escapeHtml(m.model3dHref)}">Показати в 3D →</a>` : ''}
            </li>`,
          )
          .join('')}</ul>
      </section>`;
    }).join(''),
  );

  set(
    'ex-figures',
    e.figures
      .filter((f) => f.image)
      .map((f) => block({ type: 'figure', ...f }, 0))
      .join(''),
  );

  set(
    'ex-phases',
    e.phases
      .map((p) => `<li><b>${escapeHtml(p.name)}</b><p>${rich(p.text)}</p></li>`)
      .join(''),
  );

  set(
    'ex-joints',
    e.joints
      .map(
        (j) =>
          `<tr><th scope="row">${escapeHtml(j.joint)}</th><td>${rich(j.action)}</td></tr>`,
      )
      .join(''),
  );

  set('ex-technique', e.technique.map((t) => `<li>${rich(t)}</li>`).join(''));

  set(
    'ex-nuances',
    e.nuances
      .map((n) => `<section><h3>${escapeHtml(n.title)}</h3><p>${rich(n.text)}</p></section>`)
      .join(''),
  );

  set(
    'ex-check',
    e.check
      .map(
        (c) =>
          `<details><summary>${escapeHtml(c.q)}</summary><p>${rich(c.a)}</p></details>`,
      )
      .join(''),
  );

  set('post-sources', sourcesHtml(e.sources));
  root.removeAttribute('aria-busy');
}

export function showExerciseError(): void {
  qs('[data-post]')!.hidden = true;
  qs('[data-post-error]')!.hidden = false;
}
