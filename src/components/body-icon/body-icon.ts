import type { ContentIcon } from '@/services/content.types';

const BODY =
  '<g class="mb"><circle cx="32" cy="10" r="7"/><rect x="22" y="19" width="20" height="30" rx="7"/>' +
  '<rect x="12" y="20" width="7" height="30" rx="3.5" transform="rotate(8 15 20)"/>' +
  '<rect x="45" y="20" width="7" height="30" rx="3.5" transform="rotate(-8 48 20)"/>' +
  '<rect x="23" y="47" width="8" height="44" rx="4"/><rect x="33" y="47" width="8" height="44" rx="4"/></g>';

/** SVG-іконка теми: силует людини з підсвіченою зоною або схема з механіки. */
export function bodyIcon(icon: ContentIcon): string {
  if (icon.kind === 'mech') {
    return `<svg viewBox="0 0 24 24" class="mech" aria-hidden="true">${icon.path}</svg>`;
  }
  const marks = icon.points
    .map(
      ([x, y, r]) =>
        `<circle class="hl-halo" cx="${x}" cy="${y}" r="${r + 5}"/><circle class="hl" cx="${x}" cy="${y}" r="${r}"/>`,
    )
    .join('');
  return `<svg viewBox="0 0 64 96" aria-hidden="true">${BODY}${marks}</svg>`;
}
