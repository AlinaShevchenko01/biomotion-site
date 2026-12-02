/**
 * Спільне для всіх сторінок: шапка, футер,
 * вікно реєстрації, перемикачі мови й теми і ліниве завантаження картинок.
 * Кожна сторінка викликає initLayout() у своєму головному .ts-файлі.
 * Стилі підключаються в HTML (components/head/head.html і <link> сторінки), а не тут.
 */
import { initHeader } from '@/components/header/header';
import { initFooter } from '@/components/footer/footer';
import { initAuthModal } from '@/components/auth-modal/auth-modal';
import { initI18n } from '@/i18n/i18n';
import { initThemeToggle } from '@/components/theme-toggle/theme-toggle';
import { initLazyImages } from '@/utils/lazy-images';
import { initSync } from '@/storage/sync';
import { initAuth } from '@/services/auth.service';

export function initLayout(): void {
  const page = document.body.dataset.page ?? '';
  initHeader(page);
  initFooter();
  initAuthModal();
  initI18n();
  initThemeToggle();
  initLazyImages();
  initSync();
  initAuth();
}
