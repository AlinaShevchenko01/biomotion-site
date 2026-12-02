const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const isEmail = (value: string): boolean => EMAIL_RE.test(value.trim());

/** Надійність пароля від 0 (порожній) до 4 (надійний). */
export function passwordScore(value: string): 0 | 1 | 2 | 3 | 4 {
  if (!value) return 0;
  let s = value.length >= 8 ? 1 : 0;
  if (/[A-ZА-ЯІЇЄҐ]/.test(value) && /[a-zа-яіїєґ]/.test(value)) s++;
  if (/\d/.test(value)) s++;
  if (/[^\wА-Яа-яІіЇїЄєҐґ]/.test(value) || value.length >= 12) s++;
  return Math.max(1, s) as 1 | 2 | 3 | 4;
}
