/** Ширина, нижче якої меню ховається під бургер (як $nav-burger у header.scss) */
const MOBILE = window.matchMedia('(max-width: 1023.98px)');
/** Пристрій з мишею: випадні меню відкриваються ще й наведенням */
const HOVER = window.matchMedia('(hover: hover) and (pointer: fine)');

/** Позначає активний пункт меню, вмикає випадні групи і мобільне меню. */
export function initHeader(page: string): void {
  document
    .querySelectorAll<HTMLAnchorElement>(`.main-nav [data-nav="${page}"]`)
    .forEach((a) => {
      a.setAttribute('aria-current', 'page');
      a.closest('[data-nav-group]')?.classList.add('is-current');
    });

  initGroups();

  const burger = document.querySelector<HTMLButtonElement>('.burger');
  const nav = document.getElementById('main-nav');
  if (!burger || !nav) return;

  const setOpen = (open: boolean) => {
    burger.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('is-open', open);
  };

  burger.addEventListener('click', () =>
    setOpen(burger.getAttribute('aria-expanded') !== 'true'),
  );
  nav
    .querySelectorAll('a, [data-auth-open]')
    .forEach((el) => el.addEventListener('click', () => setOpen(false)));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) {
      setOpen(false);
      burger.focus();
    }
  });
}

/**
 * Випадні групи «Практика» і «Теорія».
 * На комп'ютері: клік / Enter / пробіл / стрілка вниз відкривають, Esc і клік поза меню закривають,
 * з мишею меню відкривається й наведенням. У мобільному меню групи завжди розгорнуті.
 */
function initGroups(): void {
  const groups = Array.from(
    document.querySelectorAll<HTMLElement>('[data-nav-group]'),
  );
  if (!groups.length) return;

  const parts = (g: HTMLElement) => ({
    toggle: g.querySelector<HTMLButtonElement>('.nav-group__toggle')!,
    links: Array.from(
      g.querySelectorAll<HTMLAnchorElement>('.nav-group__menu a'),
    ),
  });
  const isOpen = (g: HTMLElement) => g.classList.contains('is-open');

  const setOpen = (g: HTMLElement, open: boolean) => {
    if (MOBILE.matches) open = true;
    g.classList.toggle('is-open', open && !MOBILE.matches);
    parts(g).toggle.setAttribute('aria-expanded', String(open));
  };
  const closeAll = (except?: HTMLElement) =>
    groups.forEach((g) => g !== except && setOpen(g, false));

  // перехід між шириною комп'ютера і телефона: скидаємо стан
  const sync = () => groups.forEach((g) => setOpen(g, false));
  MOBILE.addEventListener('change', sync);
  sync();

  groups.forEach((g) => {
    const { toggle, links } = parts(g);
    let hoverTimer = 0;

    // меню щойно відкрилось наведенням — клік по кнопці його не закриває
    let openedByHover = false;

    toggle.addEventListener('click', () => {
      if (MOBILE.matches) return;
      const open = openedByHover || !isOpen(g);
      openedByHover = false;
      closeAll(g);
      setOpen(g, open);
    });

    toggle.addEventListener('keydown', (e) => {
      if (MOBILE.matches) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        closeAll(g);
        setOpen(g, true);
        (e.key === 'ArrowDown' ? links[0] : links[links.length - 1])?.focus();
      }
    });

    g.addEventListener('keydown', (e) => {
      if (MOBILE.matches) return;
      // стрілки на самій кнопці обробляє її власний обробник вище
      const i = links.indexOf(e.target as HTMLAnchorElement);
      if (e.key === 'Escape' && isOpen(g)) {
        e.stopPropagation();
        setOpen(g, false);
        toggle.focus();
      } else if (i >= 0 && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
        e.preventDefault();
        const step = e.key === 'ArrowDown' ? 1 : -1;
        links[(i + step + links.length) % links.length].focus();
      } else if (i >= 0 && (e.key === 'Home' || e.key === 'End')) {
        e.preventDefault();
        links[e.key === 'Home' ? 0 : links.length - 1].focus();
      }
    });

    // фокус пішов за межі групи (Tab далі) — закриваємо
    g.addEventListener('focusout', (e) => {
      if (!g.contains(e.relatedTarget as Node | null)) setOpen(g, false);
    });

    g.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'mouse' || !HOVER.matches || MOBILE.matches) return;
      window.clearTimeout(hoverTimer);
      if (!isOpen(g)) openedByHover = true;
      closeAll(g);
      setOpen(g, true);
    });
    g.addEventListener('pointerleave', (e) => {
      if (e.pointerType !== 'mouse' || MOBILE.matches) return;
      // невелика пауза, щоб меню не закривалось, коли курсор на мить вийшов за край
      openedByHover = false;
      hoverTimer = window.setTimeout(() => setOpen(g, false), 200);
    });
  });

  document.addEventListener('click', (e) => {
    if (!(e.target as Element).closest('[data-nav-group]')) closeAll();
  });
}
