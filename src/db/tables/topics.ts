import type { TopicRow } from '../schema';

/**
 * Теми. У фільтрах показуються лише ті, в яких уже є тести чи колоди.
 * related — суміжні теми для блоку «Пов'язане» (див. features/related/related-graph.ts).
 */
export const rows: TopicRow[] = [
  {
    id: 'legs',
    title: 'Анатомія ніг',
    position: 1,
    related: ['skeleton', 'muscles', 'mech'],
  },
  {
    id: 'arms',
    title: 'Анатомія рук',
    position: 2,
    related: ['skeleton', 'muscles', 'mech'],
  },
  { id: 'mech', title: 'Механіка руху', position: 3, related: ['training'] },
  {
    id: 'energy',
    title: 'Енергія і метаболізм',
    position: 4,
    related: ['training'],
  },
  { id: 'skeleton', title: 'Скелет', position: 5 },
  {
    id: 'muscles',
    title: 'М’язи',
    position: 6,
    related: ['skeleton', 'mech'],
  },
  { id: 'training', title: 'Тренування', position: 7 },
];
