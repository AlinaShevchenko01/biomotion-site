import { check3dAnswer, getModel3d } from '@/services/anatomy3d.service';
import { progress, type Find3dOutcome } from '@/services/progress.service';
import { pageId, queryParam, setItemTitle } from '@/utils/query-param';
import type {
  Find3dTask,
  Layer3d,
  Model3d,
  Structure3d,
} from '@/services/content.types';
import { escapeHtml } from '@/utils/escape-html';
import { pluralUk } from '@/utils/plural-uk';
import { qs } from '@/utils/qs';
import {
  canPreload,
  loadSceneModule,
  modelFile,
  preload,
  webglAvailable,
  whenIdle,
} from './preload';
import type { AnatomyScene } from './scene';

const LAYER_LABELS: Record<Layer3d, string> = {
  superficial: 'Поверхневі м’язи',
  deep: 'Глибокі м’язи',
  bones: 'Кістки',
};

const KIND_LABELS: Record<Layer3d, string> = {
  superficial: 'Поверхневий м’яз',
  deep: 'Глибокий м’яз',
  bones: 'Кістка',
};

/** Опис структури для панелі: назви, початок, прикріплення, функція, джерело */
function infoHtml(s: Structure3d): string {
  const row = (label: string, text?: string) =>
    text ? `<dt>${label}</dt><dd>${escapeHtml(text)}</dd>` : '';
  return `
    <p class="a3-kind kind-${s.layer}">${KIND_LABELS[s.layer]}</p>
    <h2 class="a3-name">${escapeHtml(s.nameUk)}</h2>
    <p class="a3-latin"><i>${escapeHtml(s.nameLa)}</i> · ${escapeHtml(s.nameEn)}</p>
    <dl class="a3-facts">
      ${row('Початок', s.origin)}
      ${row('Прикріплення', s.insertion)}
      ${row('Функція', s.action)}
      ${row('Опис', s.description)}
    </dl>
    ${s.source.url ? `<p class="a3-source">Джерело: <a href="${escapeHtml(s.source.url)}" target="_blank" rel="noopener">${escapeHtml(s.source.citation)}</a></p>` : ''}`;
}

const shuffle = <T>(list: T[]): T[] => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

export async function initViewer(): Promise<void> {
  const section = qs('#a3')!;
  const $ = <T extends HTMLElement = HTMLElement>(id: string) =>
    qs<T>(`#${id}`, section)!;

  const fail = (text?: string) => {
    section.hidden = true;
    qs('#a3-error')!.hidden = false;
    if (text) qs('#a3-error-text')!.textContent = text;
  };

  const model = await getModel3d(pageId());
  if (!model) {
    qs('#a3-error-title')!.textContent = 'Модель не знайдено';
    return fail('Можливо, посилання застаріло. Оберіть модель зі списку.');
  }
  setItemTitle(`${model.title} — 3D-моделі BioMotion`);

  section
    .querySelectorAll('[data-a3-title]')
    .forEach((el) => (el.textContent = model.title));
  qs('[data-a3-desc]', section)!.textContent = model.description;
  $('a3-credit').innerHTML =
    `3D-модель і прев'ю: <a href="${escapeHtml(model.source)}" target="_blank" rel="noopener">${escapeHtml(model.credit)}</a>`;
  // на зібраних сторінках картинка вже є в HTML (plugins/seo.ts), тут — для dev і старих адрес ?id=
  const pic = qs('[data-a3-preview]', section)!;
  if (!pic.querySelector('img') && model.preview)
    pic.innerHTML = `<img src="${escapeHtml(model.preview)}" alt="${escapeHtml(model.title)}: 3D-модель" fetchpriority="high" />`;
  section.removeAttribute('aria-busy');

  const stage = $('a3-stage');
  const openBtn = $('a3-open');
  const loadingText = $('a3-loading-text');
  const more = $('a3-more');
  const byId = new Map(model.structures.map((s) => [s.id, s]));
  let scene: AnatomyScene | null = null;
  let opening: Promise<AnatomyScene | null> | null = null;
  let loading: Promise<void> = Promise.resolve();

  /** three.js і модель вантажаться лише тут: після кнопки або дії, якій потрібна модель */
  const open = (): Promise<AnatomyScene | null> =>
    (opening ??= openScene().then((s) => {
      if (!s) opening = null; // не вдалося — кнопкою можна спробувати ще раз
      return s;
    }));
  /** Дія зі сценою; якщо 3D ще не відкрито — спершу відкрити */
  const withScene = (fn: (s: AnatomyScene) => void) =>
    void open().then((s) => s && fn(s));

  const openFailed = (text: string): null => {
    $('a3-loading').hidden = true;
    stage.classList.remove('is-opening');
    openBtn.lastChild!.textContent = ' Спробувати ще раз';
    more.hidden = false;
    more.textContent = text;
    return null;
  };

  async function openScene(): Promise<AnatomyScene | null> {
    if (!webglAvailable()) {
      fail();
      return null;
    }
    stage.classList.add('is-opening');
    more.hidden = true;
    $('a3-loading').hidden = false;
    loadingText.textContent = 'Завантажуємо 3D…';
    const files = model!.files.map((url) => ({
      url,
      mirror: model!.mirrorFiles.includes(url),
    }));

    let s: AnatomyScene;
    try {
      const { AnatomyScene } = await loadSceneModule();
      s = new AnatomyScene($('a3-canvas'));
    } catch (e) {
      console.error(e);
      return openFailed('Не вдалося завантажити 3D. Перевірте з’єднання.');
    }
    // для перевірок у консолі під час розробки
    if (import.meta.env.DEV) Object.assign(window, { __a3: s });

    // кілька файлів (як у «Усе тіло») розбираються по черзі; працювати можна вже після першого
    let firstReady!: () => void;
    const ready = new Promise<void>((r) => (firstReady = r));
    loading = s.load(
      files.map((f) => ({
        mirror: f.mirror,
        get: (onShare: (share: number) => void) => modelFile(f.url, onShare),
      })),
      model!.structures,
      (i, share) => {
        const pct = `${Math.round(((i + share) / files.length) * 100)}%`;
        if (i === 0) loadingText.textContent = `Завантажуємо модель… ${pct}`;
        else more.textContent = `Довантажуємо решту тіла… ${pct}`;
      },
      (i) => {
        if (i === 0) firstReady();
        more.hidden = i === files.length - 1;
      },
    );
    try {
      await Promise.race([ready, loading]);
    } catch (e) {
      console.error(e);
      return openFailed('Не вдалося завантажити модель. Спробуйте ще раз.');
    }
    $('a3-loading').hidden = true;
    stage.classList.remove('is-opening', 'is-preview');
    stage.classList.add('is-open');
    loading.catch((e: unknown) => {
      console.error(e);
      more.hidden = false;
      more.textContent =
        'Частину моделі не вдалося завантажити. Оновіть сторінку.';
    });
    scene = s;
    bindScene(s);
    return s;
  }

  const syncLayerInputs = () =>
    section
      .querySelectorAll<HTMLInputElement>('[data-layer]')
      .forEach(
        (i) => (i.checked = scene?.layerOn(i.dataset.layer as Layer3d) ?? true),
      );
  const syncShowAll = () => ($('a3-showall').hidden = !scene?.hasHidden());
  const onVisibility = () => {
    syncLayerInputs();
    syncShowAll();
  };

  section
    .querySelectorAll<HTMLInputElement>('[data-layer]')
    .forEach((input) =>
      input.addEventListener('change', () =>
        scene?.setLayer(input.dataset.layer as Layer3d, input.checked),
      ),
    );
  $('a3-reset').addEventListener('click', () => scene?.resetView());
  $('a3-showall').addEventListener('click', () => {
    scene?.showAll();
    syncShowAll();
  });

  const explore = initExplore(
    model,
    () => scene,
    withScene,
    byId,
    onVisibility,
  );
  const find = initFind(model, () => scene!, byId, onVisibility);
  // ?s=<id структури> — прийшли з «Знайди в 3D» (довідник, результати тесту): одразу опис цієї структури,
  // а на моделі вона підсвітиться, щойно 3D відкриють
  const preselect = queryParam('s');
  if (preselect && byId.has(preselect)) explore.pick(preselect);

  // підказка з назвою під курсором — лише в огляді, щоб не підказувати в завданнях
  let mode: 'explore' | 'find' = 'explore';
  const tip = $('a3-tip');
  function bindScene(s: AnatomyScene) {
    s.onHover = (id, x, y) => {
      const st = id ? byId.get(id) : null;
      tip.hidden = !st || mode !== 'explore';
      if (st && mode === 'explore') {
        tip.textContent = st.nameUk;
        tip.style.transform = `translate(${x + 14}px, ${y + 14}px)`;
      }
    };
    s.onPick = (id) => (mode === 'explore' ? explore.pick(id) : find.pick(id));
    // структуру могли вибрати в списку, поки 3D ще вантажилось
    explore.sync();
  }

  const setMode = (next: typeof mode) => {
    if (next === mode) return;
    mode = next;
    section
      .querySelectorAll<HTMLButtonElement>('[data-mode]')
      .forEach((t) =>
        t.setAttribute('aria-selected', String(t.dataset.mode === mode)),
      );
    section
      .querySelectorAll<HTMLElement>('[data-panel]')
      .forEach((p) => (p.hidden = p.dataset.panel !== mode));
    scene?.clearMarks();
    tip.hidden = true;
    qs('#a3-float')!.hidden = mode !== 'find';
    explore.pick(null);
    if (mode === 'find') find.start();
  };
  /** Завдання шукаються на моделі: спершу відкрити її і дочекатися всіх файлів */
  const startFind = async () => {
    if (!(await open())) return;
    await loading.catch(() => undefined);
    setMode('find');
  };
  section.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach((tab) =>
    tab.addEventListener('click', () => {
      const next = tab.dataset.mode as typeof mode;
      if (next === 'find' && !scene) void startFind();
      else setMode(next);
    }),
  );

  openBtn.addEventListener('click', () => void open());

  // з «Мій прогрес» можна прийти одразу в завдання — тоді модель відкривається без кнопки
  if (queryParam('mode') === 'find') return startFind();

  // Комп'ютер: three.js і модель тихо довантажуються, коли сторінка вже готова, — кнопка відкриває одразу.
  // Телефон, планшет, економія трафіку чи повільне з'єднання — нічого у фоні, лише з кнопки.
  if (canPreload()) whenIdle(() => void preload(model.files));
}

/** Огляд: список структур з пошуком і опис вибраної */
function initExplore(
  model: Model3d,
  scene: () => AnatomyScene | null,
  withScene: (fn: (s: AnatomyScene) => void) => void,
  byId: Map<string, Structure3d>,
  onVisibility: () => void,
) {
  const list = qs('#a3-list')!;
  const listWrap = qs('#a3-list-wrap')!;
  const infoWrap = qs('#a3-info-wrap')!;
  const search = qs<HTMLInputElement>('#a3-search')!;
  let selected: string | null = null;

  const groups: Layer3d[] = ['superficial', 'deep', 'bones'];
  const renderList = () => {
    const q = search.value.trim().toLowerCase();
    const match = (s: Structure3d) =>
      !q ||
      [s.nameUk, s.nameLa, s.nameEn].some((n) => n.toLowerCase().includes(q));
    list.innerHTML =
      groups
        .map((layer) => {
          const items = model.structures
            .filter((s) => s.layer === layer && match(s))
            .sort((a, b) => a.nameUk.localeCompare(b.nameUk, 'uk'));
          if (!items.length) return '';
          return `<h3>${LAYER_LABELS[layer]}</h3><ul>${items
            .map(
              (s) =>
                `<li><button type="button" data-id="${s.id}"><i class="dot dot-${layer}"></i>${escapeHtml(s.nameUk)}</button></li>`,
            )
            .join('')}</ul>`;
        })
        .join('') || '<p class="a3-empty">Нічого не знайдено</p>';
  };

  const selBar = qs('#a3-sel')!;
  const hint = qs('#a3-hint');

  // Модель лишається на екрані: назва і «Сховати» з'являються поверх неї,
  // а до опису (на телефоні він під моделлю) — кнопкою «Опис ↓»
  const pick = (id: string | null) => {
    if (selected) scene()?.mark(selected, null);
    selected = id && byId.has(id) ? id : null;
    listWrap.hidden = !!selected;
    infoWrap.hidden = !selected;
    selBar.hidden = !selected;
    if (hint) hint.hidden = !!selected;
    if (!selected) return;
    scene()?.mark(selected, 'select');
    const s = byId.get(selected)!;
    qs('#a3-sel-name')!.textContent = s.nameUk;
    qs('#a3-info')!.innerHTML = infoHtml(s);
  };

  const hideSelected = () => {
    if (!selected) return;
    const id = selected;
    withScene((s) => {
      if (selected === id) pick(null);
      s.hide(id);
      onVisibility();
    });
  };

  /** 3D щойно відкрилось: показати на моделі те, що вже вибрано в списку */
  const sync = () => {
    const s = scene();
    if (!s || !selected) return;
    s.reveal(selected);
    s.mark(selected, 'select');
    onVisibility();
  };

  search.addEventListener('input', renderList);
  list.addEventListener('click', (e) => {
    const id = (e.target as HTMLElement).closest<HTMLElement>('[data-id]')
      ?.dataset.id;
    if (!id) return;
    const s = scene();
    if (s) {
      s.reveal(id);
      onVisibility();
    }
    pick(id);
    // опис видно одразу; модель відкриваємо, якщо ще ні, — тоді sync() її підсвітить
    if (!s) withScene(() => undefined);
  });
  qs('#a3-back')!.addEventListener('click', () => pick(null));
  qs('#a3-hide')!.addEventListener('click', hideSelected);
  qs('#a3-sel-hide')!.addEventListener('click', hideSelected);
  qs('#a3-sel-close')!.addEventListener('click', () => pick(null));
  qs('#a3-sel-more')!.addEventListener('click', () =>
    infoWrap.scrollIntoView({ behavior: 'smooth', block: 'start' }),
  );

  renderList();
  return { pick, sync };
}

/** «Знайди м'яз»: завдання по черзі, відповідь видно лише після влучання або «Пропустити» */
function initFind(
  model: Model3d,
  getScene: () => AnatomyScene,
  byId: Map<string, Structure3d>,
  onVisibility: () => void,
) {
  const $ = (id: string) => qs(`#${id}`)!;
  type Result = Find3dOutcome;
  /** В «Усе тіло» завдань дуже багато — беремо випадкові 30 */
  const LIMIT = 30;
  let tasks: Find3dTask[] = [];
  let index = 0;
  let mistakes = 0;
  let answered = false;
  let checking = false;
  let results = new Map<string, Result>();

  const render = () => {
    const t = tasks[index];
    mistakes = 0;
    answered = false;
    getScene().clearMarks();
    $('a3-count').textContent = `Завдання ${index + 1} з ${tasks.length}`;
    $('a3-bar').style.setProperty('--v', `${(index / tasks.length) * 100}%`);
    $('a3-prompt').textContent = t.prompt;
    $('a3-float-prompt').textContent = t.prompt;
    $('a3-deep').hidden = !t.deep;
    feedback('', '');
    $('a3-answer').innerHTML = '';
    $('a3-skip').hidden = false;
    $('a3-next').hidden = true;
  };

  /** Відгук і в панелі, і поверх моделі (на телефоні) */
  const feedback = (text: string, kind: 'ok' | 'bad' | 'reveal' | '') => {
    for (const id of ['a3-feedback', 'a3-float-fb']) {
      $(id).textContent = text;
      $(id).className = `a3-feedback${kind ? ` is-${kind}` : ''}`;
    }
  };

  const showAnswer = (id: string) => {
    answered = true;
    $('a3-answer').innerHTML = infoHtml(byId.get(id)!);
    $('a3-skip').hidden = true;
    $('a3-next').hidden = false;
    $('a3-bar').style.setProperty(
      '--v',
      `${((index + 1) / tasks.length) * 100}%`,
    );
    $('a3-next').focus({ preventScroll: true });
  };

  const finish = async () => {
    const count = (r: Result) =>
      [...results.values()].filter((v) => v === r).length;
    const ok = count('ok');
    $('a3-d-ok').textContent = String(ok);
    $('a3-d-hard').textContent = String(count('hard'));
    $('a3-d-no').textContent = String(count('no'));
    $('a3-done-title').textContent =
      ok === tasks.length
        ? 'Усе знайдено з першої спроби ✓'
        : `З першої спроби: ${ok} з ${tasks.length} ${pluralUk(tasks.length, ['структури', 'структур', 'структур'])}`;
    $('a3-retry').hidden = ok === tasks.length;
    void progress.saveModel3dResult({
      modelId: model.id,
      firstTry: ok,
      withMistakes: count('hard'),
      skipped: count('no'),
      total: tasks.length,
      finishedAt: new Date().toISOString(),
    });
    // що найчастіше не вдається в цій моделі — за всі спроби
    const weak = (await progress.getFind3dStats(model.id))
      .map((st) => ({ ...st, bad: st.withMistakes + st.skipped }))
      .filter((st) => st.bad > 0 && byId.has(st.structureId))
      .sort((a, b) => b.bad - a.bad)
      .slice(0, 5);
    $('a3-weak').hidden = !weak.length;
    $('a3-weak-list').innerHTML = weak
      .map((st) => {
        const all = st.firstTry + st.withMistakes + st.skipped;
        return `<li><span>${escapeHtml(byId.get(st.structureId)!.nameUk)}</span><b>${st.firstTry} з ${all}</b></li>`;
      })
      .join('');
    $('a3-task').hidden = true;
    $('a3-done').hidden = false;
    $('a3-float-prompt').textContent = 'Завдання пройдено';
    feedback('', '');
    getScene().clearMarks();
  };

  const start = (
    list = shuffle(model.tasks.filter((t) => getScene().has(t.id))).slice(
      0,
      LIMIT,
    ),
  ) => {
    tasks = list;
    index = 0;
    results = new Map();
    $('a3-task').hidden = false;
    $('a3-done').hidden = true;
    render();
  };

  const pick = async (id: string | null) => {
    if (!id || answered || checking || !tasks.length) return;
    const t = tasks[index];
    checking = true;
    const correct = await check3dAnswer(t.id, id);
    checking = false;
    if (correct) {
      getScene().mark(id, 'ok');
      const outcome: Result = mistakes ? 'hard' : 'ok';
      results.set(t.id, outcome);
      void progress.saveFind3dAnswer(model.id, t.id, outcome);
      feedback(
        mistakes ? `Знайдено ✓ (помилок: ${mistakes})` : 'Правильно ✓',
        'ok',
      );
      showAnswer(id);
    } else {
      mistakes++;
      getScene().flash(id, 'bad');
      // назву того, на що натиснули, показуємо — це не підказує правильну відповідь
      feedback(
        `Ні, це ${byId.get(id)?.nameUk.toLowerCase() ?? 'інша структура'}. Спробуйте ще.`,
        'bad',
      );
    }
  };

  $('a3-skip').addEventListener('click', () => {
    if (answered) return;
    const t = tasks[index];
    results.set(t.id, 'no');
    void progress.saveFind3dAnswer(model.id, t.id, 'no');
    getScene().reveal(t.id);
    onVisibility();
    getScene().mark(t.id, 'reveal');
    feedback('Ось де ця структура (підсвічено жовтим).', 'reveal');
    showAnswer(t.id);
  });
  $('a3-next').addEventListener('click', () => {
    index++;
    if (index >= tasks.length) void finish();
    else render();
  });
  $('a3-retry').addEventListener('click', () =>
    start(tasks.filter((t) => results.get(t.id) !== 'ok')),
  );
  $('a3-again').addEventListener('click', () => start());

  return { pick, start: () => start() };
}
