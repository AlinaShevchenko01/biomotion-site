import type { Exercise, MuscleRole, Topic } from '@/services/content.types';
import {
  LEVEL_LABELS,
  MUSCLE_ROLE_LABELS,
} from '@/services/content.types';
import { rich, sourcesHtml } from '@/components/article-blocks/article-blocks';
import { escapeHtml } from '@/utils/escape-html';
import { formatDateUk } from '@/utils/format-date-uk';
import { qs } from '@/utils/qs';
import { setItemTitle } from '@/utils/query-param';

const ROLES: MuscleRole[] = ['agonist', 'synergist', 'stabilizer'];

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

  // Ілюстрації — на початку сторінки, тому без відкладеного завантаження
  const figures = e.figures.filter((f) => f.image);
  const hero = qs('[data-ex-figures]', root)!;
  hero.hidden = !figures.length;
  hero.innerHTML = figures
    .map(
      (f) => `<figure class="ex-hero-fig" style="--ar: ${(f.width / f.height).toFixed(3)}">
        <a href="${escapeHtml(f.image)}" data-zoom="${escapeHtml(f.caption.replace(/\*\*/g, '').replace(/\s*\[[\d,\s]+\]/g, ''))}" title="Збільшити"><img src="${escapeHtml(f.image)}" alt="${escapeHtml(f.alt)}" width="${f.width}" height="${f.height}" decoding="async"></a>
        <figcaption>${rich(f.caption)}<span class="post-credit"><a href="${escapeHtml(f.source)}" target="_blank" rel="noopener">${escapeHtml(f.credit)}</a></span></figcaption>
      </figure>`,
    )
    .join('');

  // М'язи: ролі одна під одною, у кожній — картки м'язів
  set(
    'ex-muscles',
    ROLES.map((role) => {
      const list = e.muscles.filter((m) => m.role === role);
      if (!list.length) return '';
      const label = MUSCLE_ROLE_LABELS[role];
      return `<section class="ex-role ex-role--${role}">
        <header class="ex-role-head">
          <h3>${label.title}</h3>
          <p>${label.hint}</p>
        </header>
        <ul class="ex-role-list">${list
          .map(
            (m) => `<li class="ex-muscle">
              <b>${escapeHtml(m.nameUk)}</b>
              <i lang="la">${escapeHtml(m.nameLa)}</i>
              ${m.note ? `<p>${rich(m.note)}</p>` : ''}
              ${m.model3dHref ? `<a class="ex-3d" href="${escapeHtml(m.model3dHref)}">Показати в 3D →</a>` : ''}
            </li>`,
          )
          .join('')}</ul>
      </section>`;
    }).join(''),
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
