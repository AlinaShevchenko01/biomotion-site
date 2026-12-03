/**
 * Схема локальної бази. Назви таблиць і колонок такі самі, як будуть у Supabase,
 * тож при переїзді ці рядки просто імпортуються в базу (CSV або SQL insert).
 *
 *   topics    — теми каталогу (фільтри будуються з них)
 *   quizzes   — тести                 questions — питання тестів (quiz_id → quizzes.id)
 *   decks     — колоди флеш-карток    cards     — картки (deck_id → decks.id)
 *   articles  — статті                article_sources — джерела статей (article_id → articles.id)
 *   exercises — вправи в залі         exercise_muscles — м'язи вправи за ролями, exercise_sources — джерела
 *
 * Картинки лежать у db/storage/<bucket>/ — так само, як Supabase Storage.
 */

export type Level = 'b' | 'm' | 'a';

/** Іконка: силует з підсвіченими точками [x, y, радіус] або схема (SVG path у полі 24×24). У базі — колонка jsonb. */
export type ContentIcon =
  | { kind: 'body'; points: [number, number, number][] }
  | { kind: 'mech'; path: string };

export interface TopicRow {
  id: string;
  title: string;
  /** Порядок у фільтрі */
  position: number;
  /**
   * Суміжні теми (id): їхні матеріали показуються в блоці «Пов'язане» після матеріалів своєї теми.
   * Зв'язок працює в обидва боки, тож достатньо вказати його в одній із тем.
   */
  related?: string[];
}

/** Спільні колонки для всього, що показується в каталогах */
interface CatalogRow {
  id: string;
  topic_id: string;
  level: Level;
  title: string;
  description: string;
  icon: ContentIcon;
  /** Теги для пошуку: синоніми, латина, вправи, розмовні назви (у Supabase — text[]) */
  tags: string[];
  /** Обкладинка для картки в каталозі: файл у сховищі covers (лише атласи й посібники з відкритою ліцензією) */
  cover?: string;
  /** Автор і ліцензія обкладинки */
  cover_credit?: string;
  /** Дата додавання (РРРР-ММ-ДД). Нове показується першим */
  created_at: string;
}

export interface QuizRow extends CatalogRow {
  /** Стаття, до якої цей тест: після неї з'являється кнопка «Перевір себе» */
  article_id?: string;
  /** Тема довідника, до якої цей тест: на результатах — кнопка «← До довідника» */
  guide_id?: string;
}
export type DeckRow = CatalogRow;

/**
 * Блок тексту статті (у базі — масив у колонці body jsonb).
 * У тексті: **жирний** і посилання на джерела [1] або [1, 3] — номер = position у article_sources.
 */
export type ArticleBlock =
  | { type: 'h2'; text: string }
  | { type: 'p'; text: string }
  | { type: 'ul'; items: string[] }
  | { type: 'note'; text: string }
  | { type: 'table'; caption?: string; head: string[]; rows: string[][] }
  /** Ілюстрація: image — шлях у сховищі article-images; credit — автор і ліцензія; source — сторінка оригіналу */
  | {
      type: 'figure';
      image: string;
      alt: string;
      /** Розміри файлу в пікселях — щоб сторінка не стрибала, поки картинка вантажиться */
      width: number;
      height: number;
      caption: string;
      credit: string;
      source: string;
    };

export interface ArticleRow extends CatalogRow {
  /** Перший абзац під заголовком */
  lead: string;
  body: ArticleBlock[];
  /** Дата останньої перевірки фактів (РРРР-ММ-ДД) */
  reviewed_at?: string;
}

export type SourceKind =
  | 'review'
  | 'systematic-review'
  | 'meta-analysis'
  | 'study'
  /** Позиція професійної асоціації (напр. ACSM), заснована на огляді досліджень */
  | 'guideline'
  /** Відкритий рецензований підручник (OpenStax) */
  | 'textbook';

export interface ArticleSourceRow {
  id: string;
  article_id: string;
  /** Номер у тексті: [1], [2]… */
  position: number;
  kind: SourceKind;
  /** Бібліографічний опис: автори, назва, журнал, рік */
  citation: string;
  /** Посилання на оригінал (DOI або сторінка журналу) */
  url: string;
  /** Посилання на PubMed, якщо є */
  pubmed?: string;
}

export interface QuestionRow {
  id: string;
  quiz_id: string;
  position: number;
  /**
   * Текст питання. Анатомічний термін можна позначити як {{id терміна|українська форма}}:
   * у режимі «Українська» показується форма з тексту, у режимах «Latina» і «English» — назва зі словника anatomy_terms.
   * Не позначайте термін, якщо його переклад підказує відповідь.
   */
  text: string;
  /** Шлях у сховищі quiz-images */
  image?: string;
  image_alt?: string;
  /** Автор і ліцензія картинки — показується підписом під нею */
  image_credit?: string;
  options: string[];
  /**
   * Терміни варіантів відповіді (id з anatomy_terms), паралельно до options.
   * Для варіанта з кількох структур — масив id; null — варіант не перекладається.
   * У режимі «Українська» завжди показується текст з options.
   */
  option_terms?: (string | string[] | null)[];
  /** Номер правильної відповіді в options, з нуля */
  correct_index: number;
  explanation: string;
}

/**
 * Спільний словник анатомічних термінів (тести, згодом флеш-картки і 3D).
 * Латина й англійська — за Terminologia Anatomica 2 (FIPAT, 2019).
 */
export interface AnatomyTermRow {
  id: string;
  kind: 'bone' | 'joint' | 'muscle' | 'structure';
  name_uk: string;
  name_la: string;
  name_en: string;
  /** Номер терміна в TA2 */
  ta2_id: number;
  /** id з таблиці anatomy_sources */
  source_id: string;
  /** Пояснення, якщо термін відрізняється від звичного */
  note?: string;
}

export interface CardRow {
  id: string;
  deck_id: string;
  position: number;
  /** Лицьовий бік: термін */
  term: string;
  /** Підпис під терміном (латина, синонім) */
  subtitle?: string;
  /** Зворотний бік: пояснення */
  definition: string;
  /** Приклад у вправі */
  example?: string;
  /** Шлях у сховищі card-images */
  image?: string;
  image_alt?: string;
  /** Автор і ліцензія картинки */
  image_credit?: string;
  /** Сторінка оригіналу картинки */
  image_source?: string;
}

/** Інтерактивний атлас: одна картинка, на якій треба знайти кілька структур */
export interface AtlasRow extends CatalogRow {
  /** Файл у сховищі atlas-images */
  image: string;
  image_alt: string;
  /** Розміри файлу в пікселях: потрібні, щоб рахувати допуск однаково по обох осях */
  image_width: number;
  image_height: number;
  image_credit: string;
  image_source: string;
}

/**
 * Структура, яку треба знайти на картинці атласу.
 * zones — багатокутники у відсотках від ширини (x) і висоти (y) картинки, тож влучання не залежить від розміру екрана.
 * Кілька багатокутників — коли структура є з обох боків тіла. У Supabase — jsonb, і браузер його не отримує:
 * перевіряє серверна функція check_atlas_answer.
 */
export interface AtlasTargetRow {
  id: string;
  atlas_id: string;
  position: number;
  /** Завдання: «Вкажіть плечову кістку» */
  prompt: string;
  /** Назва структури для пояснення */
  name: string;
  /** Коротке пояснення: що це і що робить */
  explanation: string;
  zones: [number, number][][];
}

/**
 * 3D-модель (ділянка тіла) для каталогу «3D-моделі».
 * files — файли .glb у сховищі models; у кожному меші назва FMA<id> або BP<id> (BodyParts3D).
 * Модель «Все тіло» вантажить файли інших ділянок по черзі й бере їхні структури (includes).
 */
export interface Model3dRow extends CatalogRow {
  files: string[];
  /** Чиї структури показувати (id моделей). Якщо немає — лише свої */
  includes?: string[];
  /** Файли з правою рукою чи ногою: для них дзеркально домальовується лівий бік */
  mirror_files?: string[];
  /**
   * Статичне прев'ю (рендер цієї ж моделі, прозоре тло) з бакета model-previews.
   * Його видно одразу, а three.js і .glb вантажаться лише після кнопки «Відкрити 3D-модель».
   */
  preview: string;
  credit: string;
  /** Сторінка набору даних і ліцензії */
  source: string;
}

/** Шар моделі: його можна вмикати й вимикати */
export type Layer3d = 'bones' | 'deep' | 'superficial';

/** Довідник анатомічних джерел для 3D-атласу */
export interface AnatomySourceRow {
  id: string;
  citation: string;
  url: string;
}

/**
 * Структура 3D-моделі: кістка чи м'яз. meshes — назви мешів у файлі моделі (м'яз може мати кілька головок).
 * Для м'язів — початок, прикріплення й функція; для кісток — опис.
 * prompt — завдання для режиму «Знайди м'яз»; якщо його немає, структура в завданнях не бере участі.
 */
export interface Structure3dRow {
  id: string;
  model_id: string;
  meshes: string[];
  kind: 'bone' | 'muscle';
  layer: Layer3d;
  name_uk: string;
  name_la: string;
  name_en: string;
  origin?: string;
  insertion?: string;
  action?: string;
  description?: string;
  prompt?: string;
  /** id з таблиці anatomy_sources */
  source_id: string;
}

/* ---------- Довідник ---------- */

/** Вид на схемі теми довідника (напр. спереду / ззаду): картинка без підписів, номери ставляться поверх */
export interface GuideView {
  id: string;
  title: string;
  /** Файл у сховищі guide-images */
  image: string;
  alt: string;
  width: number;
  height: number;
  /** Автор і ліцензія */
  credit: string;
  /** Сторінка оригіналу */
  source: string;
}

/**
 * Тема довідника (теорія): каталог тем → сторінка теми.
 * Сторінка: вступ → схеми з номерами (views) → перелік структур за групами → текст → «Перевір себе» → джерела.
 */
export interface GuideTopicRow extends CatalogRow {
  /** Крок навчального маршруту (порядок, як у підручнику): 1, 2, 3… Теми без номера йдуть після нумерованих */
  position?: number;
  /** Заголовок блоку зі схемами й переліком; за замовчуванням «Основні кістки» */
  structures_title?: string;
  lead: string;
  /** Текст перед схемами (блоки як у статті; посилання на джерела [1]) */
  intro: ArticleBlock[];
  views: GuideView[];
  /** Текст після переліку структур */
  body: ArticleBlock[];
  /** Тест до теми */
  quiz_id?: string;
  reviewed_at?: string;
}

/**
 * Структура теми довідника (кістка, група кісток; пізніше — м'яз, суглоб).
 * marks — де ставити номер на кожному виді: { <id виду>: [x, y] у відсотках від ширини й висоти картинки }.
 * Заготовки на майбутнє: page_id — окрема сторінка структури, model3d_id + structure3d_id — кнопка «Знайди в 3D».
 */
export interface GuideStructureRow {
  id: string;
  guide_id: string;
  position: number;
  /** Група в переліку: «Осьовий скелет», «Верхня кінцівка»… */
  group: string;
  name_uk: string;
  name_la: string;
  name_en: string;
  /** Коротко: скільки кісток, де лежить (можна [1] — посилання на джерело) */
  note: string;
  marks: Record<string, [number, number]>;
  page_id?: string;
  model3d_id?: string;
  structure3d_id?: string;
}

export interface GuideSourceRow {
  id: string;
  guide_id: string;
  /** Номер у тексті: [1], [2]… */
  position: number;
  kind: SourceKind;
  citation: string;
  url: string;
  pubmed?: string;
}

/** Роль м'яза у вправі: виконує основну роботу / допомагає / утримує положення */
export type MuscleRole = 'agonist' | 'synergist' | 'stabilizer';

/** Ілюстрація вправи: файл у сховищі exercise-images (лише атласи й посібники з відкритою ліцензією) */
export interface ExerciseFigure {
  image: string;
  alt: string;
  width: number;
  height: number;
  /** Підпис; можна **жирний** і посилання [1] */
  caption: string;
  /** Автор і ліцензія */
  credit: string;
  /** Сторінка оригіналу */
  source: string;
}

/**
 * Вправа в залі: біомеханіка, м'язи за ролями, техніка і типові помилки.
 * У текстах: **жирний** і посилання [1] — номер = position у exercise_sources.
 */
export interface ExerciseRow extends CatalogRow {
  lead: string;
  /** Обладнання: «штанга», «гантелі», «власна вага»… */
  equipment: string;
  figures: ExerciseFigure[];
  /** Фази руху по черзі */
  phases: { name: string; text: string }[];
  /** Що відбувається в суглобах: суглоб → рух */
  joints: { joint: string; action: string }[];
  /** Ключові орієнтири техніки */
  technique: string[];
  /** Нюанси, варіанти і типові помилки: що каже біомеханіка */
  nuances: { title: string; text: string }[];
  /** «Перевір себе»: коротке питання і відповідь, що відкривається */
  check: { q: string; a: string }[];
  reviewed_at?: string;
}

/** М'яз у вправі. Назви — як у довіднику і 3D; model3d_id + structure3d_id → кнопка «У 3D» */
export interface ExerciseMuscleRow {
  id: string;
  exercise_id: string;
  position: number;
  role: MuscleRole;
  name_uk: string;
  name_la: string;
  /** Що робить у цій вправі; посилання на джерела [1] */
  note: string;
  model3d_id?: string;
  structure3d_id?: string;
}

export interface ExerciseSourceRow {
  id: string;
  exercise_id: string;
  /** Номер у тексті: [1], [2] */
  position: number;
  kind: SourceKind;
  citation: string;
  url: string;
  pubmed?: string;
}

export interface Tables {
  topics: TopicRow;
  quizzes: QuizRow;
  questions: QuestionRow;
  decks: DeckRow;
  cards: CardRow;
  articles: ArticleRow;
  article_sources: ArticleSourceRow;
  atlases: AtlasRow;
  atlas_targets: AtlasTargetRow;
  models3d: Model3dRow;
  structures3d: Structure3dRow;
  anatomy_sources: AnatomySourceRow;
  anatomy_terms: AnatomyTermRow;
  guide_topics: GuideTopicRow;
  guide_structures: GuideStructureRow;
  guide_sources: GuideSourceRow;
  exercises: ExerciseRow;
  exercise_muscles: ExerciseMuscleRow;
  exercise_sources: ExerciseSourceRow;
}

export type TableName = keyof Tables;
export type Bucket =
  | 'quiz-images'
  | 'card-images'
  | 'article-images'
  | 'atlas-images'
  /** Схеми довідника (без підписів) */
  | 'guide-images'
  /** Ілюстрації вправ (розділ «Вправи») */
  | 'exercise-images'
  /** Обкладинки карток у каталогах */
  | 'covers'
  /** Прев'ю 3D-моделей до їх відкриття */
  | 'model-previews'
  /** 3D-моделі (.glb, стиснені meshopt) */
  | 'models';
