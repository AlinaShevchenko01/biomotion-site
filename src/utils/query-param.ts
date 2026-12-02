/** Значення параметра з адреси сторінки: /quiz/?id=abc → queryParam('id') === 'abc' */
export const queryParam = (name: string): string | null =>
  new URLSearchParams(location.search).get(name);
