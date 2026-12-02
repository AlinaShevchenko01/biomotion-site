import type { TopicRow } from '../schema';

/** Теми. У фільтрах показуються лише ті, в яких уже є тести чи колоди. */
export const rows: TopicRow[] = [
  { id: 'legs', title: 'Анатомія ніг', position: 1 },
  { id: 'arms', title: 'Анатомія рук', position: 2 },
  { id: 'mech', title: 'Механіка руху', position: 3 },
  { id: 'energy', title: 'Енергія і метаболізм', position: 4 },
  { id: 'skeleton', title: 'Скелет', position: 5 },
  { id: 'training', title: 'Тренування', position: 6 },
];
