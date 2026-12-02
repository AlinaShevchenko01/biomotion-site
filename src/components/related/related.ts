/**
 * Блок «Пов'язане» в кінці сторінки і підказки «що далі» на екранах результатів.
 * Дані — з services/related.service.ts, HTML — з related-html.ts (той самий, що на зібраних сторінках).
 */
import {
  getNextSteps,
  getRelated,
  getReviewTargets,
  type RelKind,
  type ReviewRefs,
} from '@/services/related.service';
import { qs } from '@/utils/qs';
import { whenVisible } from '@/utils/when-visible';
import { relatedItemsHtml, reviewItemsHtml } from './related-html';

const BASE = import.meta.env.BASE_URL;

/** Заповнює блок «Пов'язане», коли до нього догортають (якщо збірка ще не вписала список) */
export function initRelated(kind: RelKind, id: string): void {
  const section = qs('[data-related]');
  const list = section && qs('[data-related-list]', section);
  if (!section || !list) return;
  const fill = async () => {
    const items = await getRelated(kind, id);
    list.innerHTML = relatedItemsHtml(items, BASE);
    section.hidden = !items.length;
  };
  if (!id) section.hidden = true;
  else if (!list.children.length) whenVisible(section, () => void fill());
}

export interface NextStepsInput {
  kind: RelKind;
  id: string;
  /** Частка правильних відповідей, 0…1 */
  score: number;
  /** Що не вдалося (питання, картки, структури атласу): за ними знаходимо конкретні розділи і структури */
  wrong?: Omit<ReviewRefs, 'exclude'>;
}

/** Нижче цього — спершу повторити теорію */
const GOOD = 0.7;

/**
 * Панель після результату. Слабкий результат — «Повторіть»: конкретні місця в довіднику, статті,
 * 3D і картки, а вже потім решта. Гарний — «Наступний крок»: складніший тест, 3D, картки, атлас.
 */
export async function renderNextSteps(
  box: HTMLElement,
  input: NextStepsInput,
): Promise<void> {
  const good = input.score >= GOOD;
  const [review, theory, next] = await Promise.all([
    input.wrong
      ? getReviewTargets({
          ...input.wrong,
          exclude: input.id ? `${input.kind}:${input.id}` : undefined,
        })
      : Promise.resolve([]),
    good || !input.id
      ? Promise.resolve([])
      : getRelated(input.kind, input.id, {
          limit: 5,
          perKind: 1,
          kinds: ['guide', 'article', 'deck', 'model3d', 'atlas'],
        }),
    good && input.id
      ? getNextSteps(input.kind, input.id, 6)
      : Promise.resolve([]),
  ]);

  const reviewTop = review.slice(0, good ? 3 : 5);
  // те, що вже є в «Повторіть», не дублюємо карткою
  const reviewPaths = new Set(reviewTop.map((r) => r.path.split(/[#?]/)[0]));
  const cards = (good ? next : theory)
    .filter((c) => !reviewPaths.has(c.path))
    .slice(0, 3);

  if (!reviewTop.length && !cards.length) {
    box.hidden = true;
    return;
  }
  box.className = `next-steps ${good ? 'is-good' : 'is-weak'}`;
  box.innerHTML = `
    <h2>${good ? 'Наступний крок' : 'Повторіть і спробуйте ще раз'}</h2>
    <p class="next-steps-lead">${
      good
        ? 'Закріпіть результат: складніший рівень, 3D-модель чи картки з тієї самої теми.'
        : 'Ось що варто перечитати. Посилання ведуть просто до потрібного розділу.'
    }</p>
    ${reviewTop.length ? `${good ? '<h3>Що ще підтягнути</h3>' : ''}<ul class="rel-review-list">${reviewItemsHtml(reviewTop, BASE)}</ul>` : ''}
    ${cards.length ? `${!good && reviewTop.length ? '<h3>А також</h3>' : ''}<ul class="related-grid related-grid--compact">${relatedItemsHtml(cards, BASE)}</ul>` : ''}`;
  box.hidden = false;
}

/** Контейнер для панелі «що далі» одразу після елемента (напр. підсумку результату) */
export function nextStepsBox(after: Element): HTMLElement {
  const next = after.nextElementSibling;
  if (next instanceof HTMLElement && next.hasAttribute('data-next-steps'))
    return next;
  const box = document.createElement('div');
  box.dataset.nextSteps = '';
  box.hidden = true;
  after.after(box);
  return box;
}
