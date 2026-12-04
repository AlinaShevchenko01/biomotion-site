import { qs } from '@/utils/qs';

/** Гість натискає «Відкрити журнал» — показуємо, що потрібна реєстрація, з кнопками входу */
export function initJournalPromo(): void {
  const btn = qs<HTMLButtonElement>('[data-jpromo-open]');
  const gate = qs('#jpromo-gate');
  if (!btn || !gate) return;
  btn.addEventListener('click', () => {
    gate.hidden = false;
    btn.setAttribute('aria-expanded', 'true');
    gate.querySelector<HTMLButtonElement>('[data-auth-open]')?.focus();
  });
}
