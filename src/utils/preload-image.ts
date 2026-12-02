/** Завантажує картинку заздалегідь (наприклад, для наступного питання), щоб не було затримки. */
export function preloadImage(src?: string): void {
  if (!src) return;
  const img = new Image();
  img.decoding = 'async';
  img.src = src;
}
