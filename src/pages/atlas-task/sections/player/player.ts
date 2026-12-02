import { checkAnswer, revealAnswer } from '@/services/atlas.service';
import type { Atlas, AtlasReveal } from '@/services/content.types';
import { progress } from '@/services/progress.service';
import { escapeHtml } from '@/utils/escape-html';
import { pluralUk } from '@/utils/plural-uk';
import { qs } from '@/utils/qs';
import { nextStepsBox, renderNextSteps } from '@/components/related/related';

/** На вузькому екрані панель стоїть над картинкою — після відповіді прокручуємо до пояснення */
const narrow = () => window.matchMedia('(max-width: 960px)').matches;

/** Допуск навколо зони в пікселях екрана: палець неточніший за мишу */
const TOLERANCE_PX: Record<string, number> = { mouse: 6, pen: 10, touch: 18 };

/**
 * Вправа атласу: завдання → позначка на картинці → перевірка → пояснення → наступне.
 * Координати рахуються у відсотках від картинки, тож усе працює за будь-якого розміру і після ресайзу.
 */
export function runAtlas(atlas: Atlas): void {
  const root = qs('#atlas')!;
  const $ = <T extends HTMLElement = HTMLElement>(name: string) =>
    qs<T>(`[data-atlas-${name}]`, root)!;
  const stage = $('stage');
  const img = $<HTMLImageElement>('img');
  const zones = qs<SVGSVGElement>('[data-atlas-zones]', root)!;
  const mark = $('mark');

  root
    .querySelectorAll('[data-atlas-title]')
    .forEach((el) => (el.textContent = atlas.title));
  img.src = atlas.image;
  img.alt = atlas.imageAlt;
  img.width = atlas.imageWidth;
  img.height = atlas.imageHeight;
  $('credit').innerHTML =
    `Ілюстрація: <a href="${escapeHtml(atlas.imageSource)}" target="_blank" rel="noopener">${escapeHtml(atlas.imageCredit)}</a>`;

  const total = atlas.targets.length;
  let index = 0;
  let results: { id: string; name: string; correct: boolean; tries: number }[] =
    [];
  let answered = false;
  let tries = 0;
  let busy = false;
  let pointerType = 'mouse';

  const showTask = () => {
    answered = false;
    tries = 0;
    $('miss').hidden = true;
    mark.hidden = true;
    zones.innerHTML = '';
    stage.classList.remove('is-answered');
    $('task').hidden = false;
    $('feedback').hidden = true;
    $('result').hidden = true;
    $('prompt').textContent = atlas.targets[index].prompt;
    $('pos').textContent = `Завдання ${index + 1} з ${total}`;
    const score = results.filter((r) => r.correct).length;
    $('score').textContent =
      `${score} ${pluralUk(score, ['знайдена', 'знайдені', 'знайдених'])}`;
    $('bar').style.setProperty('--v', `${(index / total) * 100}%`);
  };

  const drawZones = (answer: AtlasReveal) => {
    zones.innerHTML = answer.zones
      .map(
        (poly) =>
          `<polygon points="${poly.map(([x, y]) => `${x},${y}`).join(' ')}" vector-effect="non-scaling-stroke"></polygon>`,
      )
      .join('');
  };

  /** Показати правильне місце і пояснення: після влучання або «Пропустити» */
  const showReveal = (res: AtlasReveal, correct: boolean) => {
    answered = true;
    zones.dataset.state = correct ? 'ok' : 'skip';
    drawZones(res);
    stage.classList.add('is-answered');
    results.push({
      id: atlas.targets[index].id,
      name: res.name,
      correct,
      tries,
    });

    $('verdict').textContent = correct
      ? tries > 1
        ? `✓ Знайдено з ${tries}-ї спроби`
        : '✓ Правильно, з першої спроби'
      : 'Пропущено. Ось де ця структура';
    $('verdict').className = `atlas-verdict ${correct ? 'is-ok' : 'is-skip'}`;
    $('name').textContent = res.name;
    $('explanation').textContent = res.explanation;
    $('task').hidden = true;
    $('feedback').hidden = false;
    $('next').textContent = index + 1 < total ? 'Далі →' : 'Результат →';
    $('next').focus({ preventScroll: true });
    if (narrow())
      $('feedback').scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const answer = async (x: number, y: number, tolerance: number) => {
    busy = true;
    tries += 1;
    mark.style.left = `${x}%`;
    mark.style.top = `${y}%`;
    mark.className = 'atlas-mark';
    mark.hidden = false;

    const res = await checkAnswer(atlas.targets[index].id, x, y, tolerance);
    busy = false;
    if (!res) return;
    mark.classList.add(res.correct ? 'is-ok' : 'is-err');
    if (res.correct) {
      showReveal(res, true);
    } else {
      // правильне місце не підказуємо: можна спробувати ще або пропустити
      $('miss').hidden = false;
    }
  };

  const skip = async () => {
    if (answered || busy) return;
    const res = await revealAnswer(atlas.targets[index].id);
    if (!res) return;
    mark.hidden = true;
    showReveal(res, false);
  };

  const finish = () => {
    const correct = results.filter((r) => r.correct).length;
    void progress.saveAtlasResult({
      atlasId: atlas.id,
      correct,
      total,
      finishedAt: new Date().toISOString(),
    });
    mark.hidden = true;
    zones.innerHTML = '';
    $('bar').style.setProperty('--v', '100%');
    $('pos').textContent = 'Готово';
    $('score').textContent = `${correct} з ${total}`;
    $('feedback').hidden = true;
    $('result').hidden = false;
    $('total').textContent = `Ви знайшли ${correct} з ${total}`;
    $('summary').innerHTML = results
      .map(
        (r) =>
          `<li class="${r.correct ? 'is-ok' : 'is-err'}"><b>${r.correct ? '✓' : '—'}</b> ${escapeHtml(r.name)}<span>${r.correct ? (r.tries > 1 ? `з ${r.tries}-ї спроби` : 'з першої спроби') : 'пропущено'}</span></li>`,
      )
      .join('');
    // що повторити про пропущені структури або наступний крок
    void renderNextSteps(nextStepsBox(qs('.atlas-actions', root)!), {
      kind: 'atlas',
      id: atlas.id,
      score: correct / total,
      wrong: {
        atlasTargets: results.filter((r) => !r.correct).map((r) => r.id),
      },
    });
  };

  // pointerdown каже, чим натиснули (миша, палець, стилус), click — що це було саме натискання, а не прокрутка
  stage.addEventListener('pointerdown', (e) => (pointerType = e.pointerType));
  stage.addEventListener('click', (e) => {
    if (answered || busy || !$('result').hidden) return;
    const rect = img.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    if (x < 0 || x > 100 || y < 0 || y > 100) return;
    const tolerance =
      ((TOLERANCE_PX[pointerType] ?? TOLERANCE_PX.mouse) / rect.width) * 100;
    void answer(x, y, tolerance);
  });

  $('skip').addEventListener('click', () => void skip());
  $('next').addEventListener('click', () => {
    index += 1;
    if (index < total) showTask();
    else finish();
    if (narrow())
      qs('.atlas-panel', root)!.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
  });
  $('again').addEventListener('click', () => {
    index = 0;
    results = [];
    showTask();
  });

  showTask();
  root.removeAttribute('aria-busy');
}

/** Вправи з такою адресою немає */
export function showAtlasError(): void {
  qs('#atlas')!.hidden = true;
  qs('#atlas-error')!.hidden = false;
}
