/** Позначає активний пункт меню і вмикає мобільне меню. */
export function initHeader(page: string): void {
  document
    .querySelectorAll<HTMLAnchorElement>(`.main-nav [data-nav="${page}"]`)
    .forEach((a) => a.setAttribute('aria-current', 'page'));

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
}
