/**
 * Розмітка анатомічного терміна в тексті питання: {{id терміна|українська форма}}.
 * Без залежностей — цей файл читає і браузер, і плагін SEO під час збирання.
 */
export const TERM_MARK = /\{\{([a-z0-9-]+)\|([^}]+)\}\}/g;

/** id усіх термінів, позначених у тексті */
export function termIdsInText(text: string): string[] {
  return [...text.matchAll(TERM_MARK)].map((m) => m[1]);
}

/** Текст без розмітки — українською (для SEO, заголовків тощо) */
export function plainTermText(text: string): string {
  return text.replace(TERM_MARK, (_, _id, form: string) => form);
}
