import { initLayout } from '@/core/layout';
import {
  auth,
  AUTH_CHANGED,
  currentAccount,
  type User,
} from '@/services/auth.service';
import {
  getCabinetData,
  type CabinetData,
  type WeakSpot,
} from '@/services/cabinet.service';
import { MISTAKES_QUIZ_ID, progress } from '@/services/progress.service';
import { STORE_CHANGED } from '@/storage/local-store';
import { escapeHtml } from '@/utils/escape-html';
import { pluralUk } from '@/utils/plural-uk';
import { qs } from '@/utils/qs';
import { pageUrl } from '@/utils/url';

initLayout();

const KIND_LABEL: Record<WeakSpot['kind'], string> = {
  bone: 'кістка',
  muscle: 'м’яз',
  joint: 'суглоб',
  structure: 'структура',
};

const quizUrl = (id: string) =>
  id === MISTAKES_QUIZ_ID
    ? pageUrl('/quiz/?id=mistakes')
    : pageUrl(`/quiz/${encodeURIComponent(id)}/`);
const practiceUrl = (p: WeakSpot['practice']) =>
  p.kind === 'quiz'
    ? quizUrl(p.id)
    : pageUrl(`/model-3d/${encodeURIComponent(p.id)}/`);

const percentTone = (p: number) => (p >= 80 ? 'ok' : p >= 50 ? 'mid' : 'low');

function renderStreak(d: CabinetData): void {
  const s = d.streak;
  qs('[data-streak-current]')!.textContent = s.current
    ? `🔥 ${s.current}`
    : '0';
  qs('[data-streak-label]')!.textContent =
    `${pluralUk(s.current, ['день', 'дні', 'днів'])} поспіль`;
  qs('[data-streak-hint]')!.textContent = s.today
    ? 'Сьогодні вже займалися — серію продовжено.'
    : s.current
      ? 'Сьогодні ще не займалися: пройдіть тест або кілька карток, щоб не перервати серію.'
      : 'Займайтеся щодня хоча б кілька хвилин — тут рахуватиметься серія.';
  qs('[data-streak-best]')!.textContent = String(s.best);
  qs('[data-streak-days]')!.textContent = String(s.activeDays);
  qs('[data-streak-days-label]')!.textContent = `${pluralUk(s.activeDays, [
    'день',
    'дні',
    'днів',
  ])} з навчанням`;
}

function renderTiles(d: CabinetData): void {
  const t = d.totals;
  const tiles = [
    {
      value: `${t.quizzesDone}<small> з ${t.quizzesTotal}</small>`,
      label: 'тестів пройдено',
      href: '/quizzes/',
    },
    {
      value: t.avgPercent === null ? '—' : `${t.avgPercent}%`,
      label: 'середній результат',
      tone: t.avgPercent === null ? '' : percentTone(t.avgPercent),
    },
    {
      value: String(t.openMistakes),
      label: pluralUk(t.openMistakes, [
        'питання в роботі над помилками',
        'питання в роботі над помилками',
        'питань у роботі над помилками',
      ]),
      tone: t.openMistakes ? 'low' : 'ok',
      href: '/mistakes/',
    },
    {
      value: `${t.cardsLearned}<small> з ${t.cardsTotal}</small>`,
      label: 'карток вивчено',
      href: '/flashcards/',
    },
    {
      value: String(t.structuresFound),
      label: 'структур знайдено в 3D',
      href: '/atlas-3d/',
    },
  ];
  qs('[data-cab-tiles]')!.innerHTML = tiles
    .map((x) => {
      const inner = `<b class="${x.tone ?? ''}">${x.value}</b><span>${x.label}</span>`;
      return x.href
        ? `<a class="cab-tile" href="${pageUrl(x.href)}">${inner}</a>`
        : `<div class="cab-tile">${inner}</div>`;
    })
    .join('');
}

const level = (n: number) =>
  n === 0 ? 0 : n <= 2 ? 1 : n <= 9 ? 2 : n <= 24 ? 3 : 4;

function renderCalendar(d: CabinetData): void {
  const today = new Date().toLocaleDateString('sv');
  const dayTitle = (c: CabinetData['calendar'][number]) => {
    const date = new Date(`${c.day}T12:00:00`).toLocaleDateString('uk-UA', {
      day: 'numeric',
      month: 'long',
    });
    if (!c.detail) return `${date}: без занять`;
    const parts = [
      c.detail.quizzes &&
        `${c.detail.quizzes} ${pluralUk(c.detail.quizzes, ['тест', 'тести', 'тестів'])}`,
      c.detail.cards &&
        `${c.detail.cards} ${pluralUk(c.detail.cards, ['картка', 'картки', 'карток'])}`,
      c.detail.atlas && `атлас: ${c.detail.atlas}`,
      c.detail.find3d && `3D: ${c.detail.find3d}`,
    ].filter(Boolean);
    return `${date}: ${parts.join(', ')}`;
  };
  const cells = d.calendar
    .map((c) => {
      const future = c.day > today;
      return `<i data-l="${future ? 'f' : level(c.total)}"${c.day === today ? ' class="is-today"' : ''} title="${future ? '' : escapeHtml(dayTitle(c))}"></i>`;
    })
    .join('');
  qs('[data-cab-cal]')!.innerHTML =
    `<div class="cab-cal__days" aria-hidden="true"><span>Пн</span><span></span><span>Ср</span><span></span><span>Пт</span><span></span><span>Нд</span></div>` +
    `<div class="cab-cal__grid" role="img" aria-label="Календар занять: ${d.streak.activeDays} ${pluralUk(d.streak.activeDays, ['день', 'дні', 'днів'])} з навчанням">${cells}</div>`;
}

const bar = (v: number, tone = '') =>
  `<div class="cab-bar ${tone}"><i style="--v: ${Math.round(v * 100)}%"></i></div>`;

function renderTopics(d: CabinetData): void {
  qs('[data-cab-topics]')!.innerHTML = d.topics
    .map((t) => {
      const rows: string[] = [];
      if (t.quizzes.total)
        rows.push(`
          <div class="cab-topic__row">
            <span>Тести</span>
            <em>${t.quizzes.done} з ${t.quizzes.total}${t.quizzes.avg === null ? '' : ` · <b>${t.quizzes.avg}%</b>`}</em>
            ${bar((t.quizzes.avg ?? 0) / 100, t.quizzes.avg === null ? '' : percentTone(t.quizzes.avg))}
          </div>`);
      if (t.cards.total)
        rows.push(`
          <div class="cab-topic__row">
            <span>Картки</span>
            <em>${t.cards.learned} з ${t.cards.total} вивчено</em>
            ${bar(t.cards.learned / t.cards.total, 'ok')}
          </div>`);
      const extra = [
        t.atlas.total && `атлас ${t.atlas.done} з ${t.atlas.total}`,
        t.models3d.total && `3D ${t.models3d.done} з ${t.models3d.total}`,
      ].filter(Boolean);
      return `
        <li class="cab-topic">
          <h3>${escapeHtml(t.title)}</h3>
          ${rows.join('')}
          ${extra.length ? `<p class="cab-topic__extra">Пройдено: ${extra.join(' · ')}</p>` : ''}
        </li>`;
    })
    .join('');
}

function renderWeak(d: CabinetData): void {
  const list = qs('[data-cab-weak]')!;
  if (!d.weak.length) {
    list.innerHTML = `<li class="cab-none">Поки нічого: помилки в тестах і «Знайди м’яз» з’являться тут.</li>`;
    return;
  }
  list.innerHTML = d.weak
    .map(
      (w) => `
      <li class="cab-weak__item">
        <div class="cab-weak__name">
          <b>${escapeHtml(w.name)}</b>
          <i lang="la">${escapeHtml(w.latin)}</i>
          <span class="cab-chip">${KIND_LABEL[w.kind]}</span>
        </div>
        <div class="cab-weak__stat">
          ${bar(w.wrong / w.total, 'low')}
          <span>${w.wrong} ${pluralUk(w.wrong, ['помилка', 'помилки', 'помилок'])} з ${w.total} ${pluralUk(w.total, ['спроби', 'спроб', 'спроб'])}</span>
        </div>
        <a href="${practiceUrl(w.practice)}">${w.practice.kind === 'quiz' ? 'Тест' : '3D'}: ${escapeHtml(w.practice.title)} →</a>
      </li>`,
    )
    .join('');
}

const HISTORY_SHOWN = 10;

function renderHistory(d: CabinetData, all = false): void {
  const list = qs('[data-cab-history]')!;
  const more = qs<HTMLButtonElement>('[data-cab-history-more]')!;
  if (!d.history.length) {
    list.innerHTML = `<li class="cab-none">Ще жодного тесту. <a href="${pageUrl('/quizzes/')}">Обрати тест →</a></li>`;
    more.hidden = true;
    return;
  }
  const items = all ? d.history : d.history.slice(0, HISTORY_SHOWN);
  list.innerHTML = items
    .map((h) => {
      const p = h.total ? Math.round((h.correct / h.total) * 100) : 0;
      const when = new Date(h.finishedAt).toLocaleString('uk-UA', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      });
      const title = escapeHtml(h.title);
      return `
        <li class="cab-hist">
          <span class="cab-hist__score ${percentTone(p)}">${p}%</span>
          <div class="cab-hist__main">
            ${h.exists ? `<a href="${quizUrl(h.quizId)}">${title}</a>` : `<span>${title}</span>`}
            <small>${h.correct} з ${h.total} правильно · <time datetime="${h.finishedAt}">${when}</time></small>
          </div>
        </li>`;
    })
    .join('');
  more.hidden = all || d.history.length <= HISTORY_SHOWN;
  more.textContent = `Показати всі (${d.history.length})`;
  more.onclick = () => renderHistory(d, true);
}

async function render(): Promise<void> {
  const d = await getCabinetData();
  qs('[data-cab-empty]')!.hidden = d.hasAnyData;
  renderStreak(d);
  renderTiles(d);
  renderCalendar(d);
  renderTopics(d);
  renderWeak(d);
  renderHistory(d);
  const mb = qs('[data-cab-mistakes-btn]')!;
  mb.textContent = d.totals.openMistakes
    ? `Робота над помилками (${d.totals.openMistakes})`
    : 'Робота над помилками';
}

function initDataTools(): void {
  const status = qs('[data-cab-data-status]')!;
  qs('[data-cab-export]')!.addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(progress.exportBackup(), null, 1)], {
      type: 'application/json',
    });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `biomotion-progress-${new Date().toLocaleDateString('sv')}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    status.textContent = 'Файл збережено в завантаження.';
  });
  const input = qs<HTMLInputElement>('[data-cab-import]')!;
  input.addEventListener('change', async () => {
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    try {
      const n = progress.importBackup(JSON.parse(await file.text()));
      status.textContent = n
        ? `Додано ${n} ${pluralUk(n, ['запис', 'записи', 'записів'])}. Нічого не стерто: при збігу лишився новіший запис.`
        : 'У файлі немає нічого нового — усе вже є в цьому браузері.';
      void render();
    } catch (err) {
      status.textContent =
        err instanceof SyntaxError
          ? 'Не вдалося прочитати файл: це не JSON.'
          : `Не вдалося відновити: ${(err as Error).message}.`;
    }
  });
}

function renderAccount(user: User | null): void {
  if (!user) return;
  qs('[data-account-name]')!.textContent = user.name || user.email;
  qs('[data-account-email]')!.textContent = user.name ? `(${user.email})` : '';
}

function initAccountTools(): void {
  const status = qs('[data-account-status]')!;
  renderAccount(currentAccount());
  window.addEventListener(AUTH_CHANGED, (e) => {
    renderAccount((e as CustomEvent<User | null>).detail);
    void render();
  });

  const signOut = qs<HTMLButtonElement>('[data-account-signout]')!;
  signOut.addEventListener('click', async () => {
    signOut.disabled = true;
    await auth.signOut();
    signOut.disabled = false;
    qs('[data-cab-data-status]')!.textContent =
      'Ви вийшли. Прогрес лишився в акаунті і повернеться, коли ви знову увійдете.';
  });

  const del = qs<HTMLButtonElement>('[data-account-delete]')!;
  del.addEventListener('click', async () => {
    const ok = window.confirm(
      'Видалити акаунт? Профіль і весь прогрес на сервері буде стерто назавжди, відновити їх не вийде.\n\nПорада: спершу можна завантажити копію прогресу у файл.',
    );
    if (!ok) return;
    del.disabled = true;
    const r = await auth.deleteAccount();
    del.disabled = false;
    if (r.error) status.textContent = `Не вдалося видалити: ${r.error}.`;
    else
      qs('[data-cab-data-status]')!.textContent =
        'Акаунт і весь прогрес на сервері видалено.';
  });
}

initDataTools();
initAccountTools();
void render();
// дані змінилися в іншій вкладці — оновлюємо
window.addEventListener('storage', (e) => {
  if (e.key?.startsWith('bm-store:')) void render();
});
window.addEventListener(STORE_CHANGED, (e) => {
  if (!(e as CustomEvent<{ local: boolean }>).detail.local) void render();
});
