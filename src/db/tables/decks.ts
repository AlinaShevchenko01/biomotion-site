import type { DeckRow } from '../schema';

/** Колоди флеш-карток. Кількість карток рахується сама з таблиці cards. */
export const rows: DeckRow[] = [
  {
    id: 'thigh-muscles',
    topic_id: 'legs',
    level: 'b',
    title: "М'язи стегна",
    description: "Назва м'яза → де він і що робить у вправах.",
    icon: { kind: 'body', points: [[27, 60, 7]] },
    cover: 'thigh-muscles.webp',
    cover_credit:
      "Michael Gasperl за Gray's Anatomy (1918), суспільне надбання",
    tags: [
      "м'язи",
      'стегно',
      'нога',
      'ноги',
      'квадрицепс',
      'біцепс стегна',
      'задня поверхня стегна',
      'хамстрінги',
      'сідниці',
      'сідничні',
      'аддуктори',
      'привідні',
      'кравецький',
      'клубово-поперековий',
      'присід',
      'випади',
      'тяга',
      'gluteus',
      'quadriceps',
      'hamstrings',
    ],
    created_at: '2026-12-02',
  },
];
