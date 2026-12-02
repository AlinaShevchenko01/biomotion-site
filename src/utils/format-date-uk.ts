/** '2026-12-02' → '2 грудня 2026' */
export const formatDateUk = (iso: string): string =>
  new Date(`${iso}T00:00:00`)
    .toLocaleDateString('uk-UA', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })
    .replace(' р.', '');
