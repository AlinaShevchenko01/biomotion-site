/**
 * Дані так, як їх бачать сторінки. Сервіси перетворюють рядки бази (snake_case) у ці типи,
 * тож сторінкам байдуже, звідки дані: з локальної бази чи з Supabase.
 */
import type {
  ArticleBlock,
  ContentIcon,
  ExerciseFigure,
  Level,
  MuscleRole,
  SourceKind,
} from '@/db/schema';

export type {
  ArticleBlock,
  ContentIcon,
  ExerciseFigure,
  Level,
  MuscleRole,
  SourceKind,
};

export interface Topic {
  id: string;
  title: string;
}

/** Спільне для всього, що показується в каталогах (тести, колоди, пізніше статті) */
export interface CatalogItem {
  id: string;
  topicId: string;
  level: Level;
  title: string;
  description: string;
  icon: ContentIcon;
  tags: string[];
  /** URL обкладинки (якщо є) */
  cover?: string;
  coverCredit?: string;
  addedAt: string;
}

export interface QuizMeta extends CatalogItem {
  questionCount: number;
  minutes: number;
  /** Стаття, до якої цей тест (якщо є) */
  articleId?: string;
  /** Тема довідника, до якої цей тест (якщо є) */
  guideId?: string;
}

export interface QuizQuestion {
  id: string;
  text: string;
  image?: string;
  imageAlt?: string;
  imageCredit?: string;
  options: string[];
  /** id термінів кожного варіанта (порожньо — варіант не перекладається) */
  optionTerms: string[][];
  correctIndex: number;
  explanation: string;
}

/** Анатомічний термін трьома мовами (латина й англійська — за TA2) */
export interface AnatomyTerm {
  id: string;
  uk: string;
  la: string;
  en: string;
}

export interface Quiz extends QuizMeta {
  questions: QuizQuestion[];
  /** Терміни, які трапляються в питаннях і варіантах цього тесту */
  terms: Record<string, AnatomyTerm>;
}

export interface DeckMeta extends CatalogItem {
  cardCount: number;
  cardIds: string[];
}

export interface Flashcard {
  id: string;
  term: string;
  subtitle?: string;
  definition: string;
  example?: string;
  image?: string;
  imageAlt?: string;
  imageCredit?: string;
  imageSource?: string;
}

export interface Deck extends DeckMeta {
  cards: Flashcard[];
}

export interface ArticleMeta extends CatalogItem {
  readingMinutes: number;
}

export interface ArticleSource {
  n: number;
  kind: SourceKind;
  citation: string;
  url: string;
  pubmed?: string;
}

export interface Article extends ArticleMeta {
  lead: string;
  body: ArticleBlock[];
  reviewedAt?: string;
  sources: ArticleSource[];
}

export const SOURCE_KIND_LABELS: Record<SourceKind, string> = {
  review: 'Огляд',
  'systematic-review': 'Систематичний огляд',
  'meta-analysis': 'Метааналіз',
  study: 'Дослідження',
  guideline: 'Позиція асоціації',
  textbook: 'Підручник',
};

export const LEVEL_LABELS: Record<Level, string> = {
  b: 'Базовий',
  m: 'Середній',
  a: 'Поглиблений',
};

export const LEVEL_CLASS: Record<Level, string> = {
  b: 'lvl-1',
  m: 'lvl-2',
  a: 'lvl-3',
};

export interface AtlasMeta extends CatalogItem {
  targetCount: number;
}

export interface AtlasTask {
  id: string;
  prompt: string;
}

export interface Atlas extends AtlasMeta {
  image: string;
  imageAlt: string;
  imageWidth: number;
  imageHeight: number;
  imageCredit: string;
  imageSource: string;
  targets: AtlasTask[];
}

/** Правильне місце і пояснення — віддаються лише після влучання або «Пропустити» */
export interface AtlasReveal {
  name: string;
  explanation: string;
  /** Багатокутники у відсотках — щоб підсвітити правильне місце */
  zones: [number, number][][];
}

/** Відповідь сервера на спробу. Якщо не влучили — лише false, без підказки, де правильне місце */
export type AtlasAnswer =
  ({ correct: true } & AtlasReveal) | { correct: false };

/* ---------- 3D-атлас ---------- */
export type { Layer3d } from '@/db/schema';

/** Кістка чи м'яз 3D-моделі з описом */
export interface Structure3d {
  id: string;
  /** Назви мешів у файлі моделі */
  meshes: string[];
  kind: 'bone' | 'muscle';
  layer: import('@/db/schema').Layer3d;
  nameUk: string;
  nameLa: string;
  nameEn: string;
  origin?: string;
  insertion?: string;
  action?: string;
  description?: string;
  source: { citation: string; url: string };
}

/** Завдання режиму «Знайди м'яз» — без відповіді */
export interface Find3dTask {
  id: string;
  prompt: string;
  /** Структура глибокого шару: щоб її побачити, треба сховати поверхневі м'язи */
  deep: boolean;
}

export interface Model3dMeta extends CatalogItem {
  structureCount: number;
  taskCount: number;
}

export interface Model3d extends Model3dMeta {
  /** URL файлів .glb у порядку завантаження */
  files: string[];
  /** Які з цих файлів дзеркалити на лівий бік */
  mirrorFiles: string[];
  /** Картинка-прев'ю, поки 3D не відкрито */
  preview?: string;
  credit: string;
  source: string;
  structures: Structure3d[];
  tasks: Find3dTask[];
}

/* ---------- Довідник ---------- */
export type { GuideView } from '@/db/schema';

export interface GuideTopicMeta extends CatalogItem {
  structureCount: number;
  viewCount: number;
  /** Крок навчального маршруту */
  position?: number;
}

export interface GuideStructure {
  id: string;
  /** Номер на схемах і в переліку */
  n: number;
  group: string;
  nameUk: string;
  nameLa: string;
  nameEn: string;
  note: string;
  marks: Record<string, [number, number]>;
}

export interface GuideTopic extends GuideTopicMeta {
  lead: string;
  intro: ArticleBlock[];
  views: import('@/db/schema').GuideView[];
  body: ArticleBlock[];
  structures: GuideStructure[];
  /** Заголовок блоку зі схемами й переліком */
  structuresTitle?: string;
  sources: ArticleSource[];
  quizId?: string;
  reviewedAt?: string;
}

/* ---------- Вправи ---------- */

export interface ExerciseMeta extends CatalogItem {
  equipment: string;
  /** Назви м'язів-агоністів для картки каталогу */
  agonists: string[];
}

export interface ExerciseMuscle {
  role: MuscleRole;
  nameUk: string;
  nameLa: string;
  note: string;
  /** Адреса структури в 3D-моделі, якщо вона є */
  model3dHref?: string;
}

export interface Exercise extends ExerciseMeta {
  lead: string;
  figures: ExerciseFigure[];
  phases: { name: string; text: string }[];
  joints: { joint: string; action: string }[];
  technique: string[];
  nuances: { title: string; text: string }[];
  check: { q: string; a: string }[];
  muscles: ExerciseMuscle[];
  reviewedAt?: string;
  sources: ArticleSource[];
}

export const MUSCLE_ROLE_LABELS: Record<
  MuscleRole,
  { title: string; hint: string }
> = {
  agonist: {
    title: 'Агоністи',
    hint: 'Головні рушії руху: виконують основну роботу',
  },
  synergist: { title: 'Синергісти', hint: 'Допомагають агоністам' },
  stabilizer: { title: 'Стабілізатори', hint: 'Утримують суглоби і хребет' },
};
