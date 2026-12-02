/**
 * Збільшення картинки поверх сторінки.
 * Відкривається кліком по посиланню з data-zoom, закривається хрестиком, кліком по фону, Esc
 * або свайпом угору чи вниз на телефоні. Поки відкрито, сторінка не прокручується.
 */
let box: HTMLDialogElement | null = null;

function create(): HTMLDialogElement {
  const d = document.createElement('dialog');
  d.className = 'lightbox';
  d.setAttribute('aria-label', 'Збільшена картинка');
  d.innerHTML = `
    <button type="button" class="lightbox__close" aria-label="Закрити">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
    </button>
    <figure class="lightbox__figure">
      <img class="lightbox__img" alt="" />
      <figcaption class="lightbox__caption"></figcaption>
    </figure>`;
  document.body.append(d);

  const close = () => d.close();
  d.querySelector('.lightbox__close')!.addEventListener('click', close);
  // клік повз картинку (по темному фону) закриває
  d.addEventListener('click', (e) => {
    if (!(e.target as Element).closest('.lightbox__img, .lightbox__caption'))
      close();
  });
  d.addEventListener('close', () => {
    document.documentElement.classList.remove('is-locked');
    d.querySelector<HTMLImageElement>('.lightbox__img')!.removeAttribute('src');
  });

  // свайп на телефоні: потягнули картинку вгору чи вниз — закрили
  let startY: number | null = null;
  const img = d.querySelector<HTMLImageElement>('.lightbox__img')!;
  d.addEventListener('touchstart', (e) => (startY = e.touches[0].clientY), {
    passive: true,
  });
  d.addEventListener(
    'touchmove',
    (e) => {
      if (startY === null) return;
      const dy = e.touches[0].clientY - startY;
      img.style.transform = `translateY(${dy}px)`;
      img.style.opacity = String(Math.max(0.3, 1 - Math.abs(dy) / 400));
    },
    { passive: true },
  );
  d.addEventListener('touchend', (e) => {
    if (startY === null) return;
    const dy = e.changedTouches[0].clientY - startY;
    startY = null;
    img.style.transform = '';
    img.style.opacity = '';
    if (Math.abs(dy) > 80) close();
  });
  return d;
}

export function openLightbox(src: string, alt: string, caption = ''): void {
  box ??= create();
  const img = box.querySelector<HTMLImageElement>('.lightbox__img')!;
  img.src = src;
  img.alt = alt;
  const cap = box.querySelector<HTMLElement>('.lightbox__caption')!;
  cap.textContent = caption;
  cap.hidden = !caption;
  document.documentElement.classList.add('is-locked');
  box.showModal();
  box.querySelector<HTMLButtonElement>('.lightbox__close')!.focus();
}

/** Підключає збільшення до всіх посилань з data-zoom усередині root (і тих, що з'являться пізніше) */
export function initLightbox(root: ParentNode = document): void {
  root.addEventListener('click', (e) => {
    const link = (e.target as Element).closest<HTMLAnchorElement>(
      'a[data-zoom]',
    );
    if (!link) return;
    e.preventDefault();
    const img = link.querySelector('img');
    openLightbox(link.href, img?.alt ?? '', link.dataset.zoom ?? '');
  });
}
