/**
 * Примітка структури довідника з мітками на кшталт «**Початок:** … **Функція:** …».
 * Якщо міток щонайменше дві, примітка показується як список «мітка — текст»:
 * так початок, прикріплення, функцію й іннервацію м'яза видно з першого погляду.
 * Текст до першої мітки лишається звичайним абзацом. Примітки без міток (кістки, терміни)
 * не змінюються. `rich` — та сама функція розмітки, що й для решти тексту (жирний, [1]).
 */
const LABEL = /\*\*([^*]+?):\*\*/g;

export function noteHtml(
  note: string,
  rich: (t: string) => string,
  esc: (t: string) => string,
): string {
  const marks = [...note.matchAll(LABEL)];
  if (marks.length < 2) return `<span class="gd-note">${rich(note)}</span>`;

  const lead = note.slice(0, marks[0].index).trim();
  const rows = marks
    .map((m, i) => {
      const start = m.index + m[0].length;
      const end = i + 1 < marks.length ? marks[i + 1].index : note.length;
      return `<dt>${esc(m[1].trim())}</dt><dd>${rich(note.slice(start, end).trim())}</dd>`;
    })
    .join('');

  return `${lead ? `<span class="gd-note">${rich(lead)}</span>` : ''}<dl class="gd-facts">${rows}</dl>`;
}
