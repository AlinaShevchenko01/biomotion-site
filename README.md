# BioMotion

Навчальний портал з анатомії та біомеханіки руху. Vite + TypeScript + SCSS, багатосторінковий сайт без фреймворку.

## Запуск

```bash
npm install      # один раз після оновлення package.json
npm run dev      # http://localhost:5173  (довідник: /guide/, тести: /quizzes/, флеш-картки: /flashcards/, статті: /articles/, 3D-моделі: /atlas-3d/)
npm run build    # перевірка типів + збірка в dist/
npm run preview  # перегляд зібраного сайту
```

## Структура

```
plugins/                    власні плагіни Vite
  html-partials.ts          <include src="…"> для HTML-розділів + чисті адреси сторінок
  images-to-webp.ts         автоматичне перетворення .png/.jpg → .webp
public/                     файли «як є» (favicon)
image-sources/              оригінали картинок після конвертації (на сайт не потрапляють)
src/
  pages/                    кожна папка = сторінка сайту
    home/
      index.html            каркас сторінки: лише підключення розділів
      home.ts               точка входу сторінки
      home.scss             підключає стилі розділів
      sections/
        hero/               hero.html · hero.scss · images/
        formats/  progress/  articles/
    quizzes/                index.html · quizzes.ts · quizzes.scss · sections/{intro,catalog,how}
    flashcards/             каталог колод · sections/{intro,catalog,how}
    deck/                   вивчення колоди: /deck/?id=<id колоди> · sections/study
    quiz/                   проходження тесту: /quiz/?id=<id тесту> · sections/{player,result}
    articles/               каталог статей · sections/{intro,catalog}
    article/                стаття: /article/?id=<id статті> · sections/content
    atlas/                  каталог вправ атласу · sections/{intro,catalog,how}
    atlas-task/             вправа атласу: /atlas-task/?id=<id> · sections/player
    guide/                  довідник (теорія), каталог тем · sections/{intro,catalog}
    guide-topic/            тема довідника: /guide-topic/?id=<id> · sections/content
  components/               спільні блоки (HTML + SCSS + TS поруч)
    head/  header/  footer/  auth-modal/  filters/  catalog/  page-intro/  topic-card/  how-steps/
  features/                 спільна логіка, що використовується кількома сторінками
    catalog/                каталог: фільтри з даних, пошук, по 6 + «Показати ще» (тести і флеш-картки)
    spaced-repetition/      інтервальне повторення карток, серія днів
  db/                       локальна база — копія майбутньої Supabase
    schema.ts               таблиці й колонки
    client.ts               select(таблиця, умова) і fileUrl(сховище, файл) — як у Supabase
    tables/                 topics · quizzes · questions · decks · cards · articles · article_sources · atlases · atlas_targets (кожна таблиця — один файл)
    storage/                картинки: quiz-images/ · card-images/ · article-images/ · atlas-images/ · covers/ (як Supabase Storage)
  storage/                  дані користувача з синхронізацією (див. «Прогрес і синхронізація»)
  services/                 сторінки беруть дані лише звідси; при переїзді на Supabase міняються тільки ці файли
    quiz.service.ts  deck.service.ts  article.service.ts  topic.service.ts  progress.service.ts  auth.service.ts
  utils/                    маленькі функції, кожна в окремому файлі
    qs.ts  storage.ts  validators.ts  when-visible.ts  lazy-module.ts  lazy-images.ts  lazy.config.ts
  core/layout.ts            запускає спільне для всіх сторінок
  i18n/                     перемикач мови і англійські переклади
  styles/                   токени (кольори, шрифти, брейкпоінти), міксини, база, кнопки
  assets/images/            спільні картинки (логотип)
```

### Правила

- **Новий розділ сторінки** — папка в `pages/<сторінка>/sections/<розділ>/` з `<розділ>.html`, `<розділ>.scss`, за потреби `<розділ>.ts` і `images/`. Підключіть HTML через `<include src="./sections/…">` в `index.html` сторінки, а SCSS — через `@use` у `<сторінка>.scss`.
- **Стилі сторінки** підключаються в `<head>` тегом `<link rel="stylesheet" href="./<сторінка>.scss">`, спільні — у `components/head/head.html` (`styles/layout.scss`). Не імпортуйте `.scss` з `.ts`: тоді стилі з'являються із запізненням і сторінка «смикається».
- **Нова сторінка** — папка в `src/pages/` з `index.html`. Vite підхопить її сам, адреса буде `/<папка>/`.
- **Шляхи** в HTML: відносні (`./images/x.webp`) або від `src` через `@/` (`@/assets/images/logo.svg`).
- **Спільна функція** — окремий файл у `utils/` (дрібниці) або `features/` (більша логіка). Сторінка лише імпортує й викликає.
- **Дані з сервера** — тільки через `services/`. Коли підключимо Supabase, міняються лише ці файли.

## Картинки й швидкість

- Кладіть `.png` / `.jpg` у папку `images/` розділу — під час `npm run dev` чи `npm run build` вони стануть `.webp` (якість 80, ширина до 2400 px), а оригінал переїде в `image-sources/`. У коді посилайтесь на `.webp`.
- Картинки, на які посилається код, Vite копіює в `dist/assets` з хешем у назві (довге кешування). Дрібні до 4 КБ вбудовуються прямо в код.
- `<img>` без атрибута `loading` автоматично отримують `loading="lazy"` і `decoding="async"`. Для першої великої картинки на екрані ставте `fetchpriority="high"`.
- Некритичне вантажиться за 300 px до появи на екрані (`utils/lazy.config.ts`):
  - код розділу: `lazyModule('#articles', () => import('./sections/articles/articles'), (m) => m.init())` — Vite винесе його в окремий файл;
  - фонові картинки: `<div data-bg="/шлях.webp">`.
- CSS і JS розбиваються по сторінках: кожна сторінка вантажить лише своє плюс спільне.

## Як додати тест, колоду або статтю

Усі дані лежать у `src/db` так само, як лежатимуть у Supabase: один тест = один рядок у таблиці, без окремих папок.

**Тест**

1. `src/db/tables/quizzes.ts` — додайте рядок: `id` (латиницею через дефіс), `topic_id`, `level` (`b` / `m` / `a`), назва, опис, іконка, `tags` (слова для пошуку), `created_at`.
2. `src/db/tables/questions.ts` — додайте питання з `quiz_id` цього тесту і `position` (порядок).
3. Картинки питань — у `src/db/storage/quiz-images/`, у питанні пишіть лише назву файлу: `image: 'leg-femur.webp'`, автора й ліцензію — в `image_credit`.
4. Тест до статті: у рядку тесту вкажіть `article_id`. Наприкінці статті з'явиться блок «Перевір себе», а на результатах тесту — кнопка «← До статті». Тест так само є в каталозі «Тести». Питання будуйте лише на фактах зі статті та її джерел.

**Колода флеш-карток**

1. `src/db/tables/decks.ts` — рядок колоди (ті самі поля).
2. `src/db/tables/cards.ts` — картки з `deck_id` і `position`: `term`, `subtitle`, `definition`, `example`, `image`, `image_alt`, `image_credit` (автор і ліцензія), `image_source` (сторінка оригіналу).
3. Картинки карток — у `src/db/storage/card-images/`.

**Стаття**

1. `src/db/tables/articles.ts` — рядок статті (ті самі поля, що в тесту) + `lead`, `body` (блоки `h2`, `p`, `ul`, `note`, `table`, `figure`) і `reviewed_at`. Посилання на джерело в тексті — `[1]`, жирний — `**так**`.
2. `src/db/tables/article_sources.ts` — джерела з `article_id` і `position` (номер у тексті): лише рецензовані дослідження й огляди, з DOI-посиланням і PubMed.
3. Картинки — у `src/db/storage/article-images/`; у блоці `figure` вкажіть `width` і `height` файлу, `credit` і `source`.

**Вправа інтерактивного атласу**

1. Картинка без підписів — у `src/db/storage/atlas-images/`.
2. `src/db/tables/atlases.ts` — рядок вправи (ті самі поля, що в тесту) + `image`, `image_alt`, `image_width`, `image_height`, `image_credit`, `image_source`.
3. `src/db/tables/atlas_targets.ts` — що треба знайти: `prompt` («Вкажіть …»), `name`, `explanation` і `zones` — багатокутники у відсотках від ширини й висоти картинки `[[x, y], …]`; якщо структура є з обох боків — два багатокутники.
   Перевірка влучання — `checkAnswer` в `services/atlas.service.ts` (функції в `features/hit-test`). Допуск: миша 6 px, палець 18 px.
   У Supabase зони не віддаються в браузер: перевірку робить серверна функція `check_atlas_answer` з тими самими параметрами.

**Вправа в залі** (розділ «Вправи»: `/exercises/`, розбір — `/exercise/?id=<id>`)

1. `src/db/tables/exercises.ts` — рядок вправи (поля каталогу) + `lead`, `equipment`, `figures` (ілюстрації з атласів: файл у `src/db/storage/exercise-images/`, розміри, підпис, автор і ліцензія, сторінка оригіналу), `phases` (фази руху), `joints` (суглоб → рух), `technique` (орієнтири), `nuances` (нюанси й варіанти з даними досліджень), `check` (питання «Перевір себе» з відповіддю), `reviewed_at`.
2. `src/db/tables/exercise_muscles.ts` — м'язи з `exercise_id`, `position` і `role`: `agonist` (агоністи), `synergist` (синергісти), `stabilizer` (стабілізатори); `name_uk`, `name_la`, `note` з посиланнями [1]. `model3d_id` + `structure3d_id` (id з `structures3d`) — кнопка «Показати в 3D».
3. `src/db/tables/exercise_sources.ts` — джерела (як у статті): ЕМГ-дослідження, огляди, з DOI і PubMed.
4. У Supabase таблиці створює міграція `supabase/migrations/20261203000000_exercises.sql`.

**Обкладинка в каталозі** — файл у `src/db/storage/covers/`, у рядку `cover` і `cover_credit`.

Картинки для тестів, карток, атласу і статей — лише з анатомічних атласів і медичних посібників з відкритою ліцензією, з автором і ліцензією.
Зміст статті будується сам із заголовків `h2`, час читання рахується сам.

**Тема довідника** (теорія: схеми з номерами, назви UA / латина / EN, текст, джерела, тест)

1. `src/db/tables/guide_topics.ts` — рядок теми (поля каталогу) + `lead`, `intro` і `body` (блоки, як у статті), `views` (схеми без підписів: файл у `src/db/storage/guide-images/`, розміри, автор і ліцензія, сторінка оригіналу), `quiz_id` (тест до теми).
2. `src/db/tables/guide_structures.ts` — структури з `guide_id` і `position` (= номер на схемі): `group`, `name_uk`, `name_la`, `name_en`, `note` (з посиланнями [1]) і `marks` — де стоїть номер на кожній схемі, `{ front: [x, y], back: [x, y] }` у відсотках. Заготовки на майбутнє: `page_id` (сторінка кістки чи м'яза), `model3d_id` + `structure3d_id` (кнопка «Знайди в 3D»).
   **Схеми однієї теми (спереду, ззаду, збоку) — завжди однакового розміру й масштабу.** Оригінали кладіть у `image-sources/guide/` і проганяйте разом:
   `node scripts/normalize-views.mjs 1600 src/db/storage/guide-images image-sources/guide/<тема>-front.svg image-sources/guide/<тема>-back.svg` — скрипт обрізає фігуру по контурах, робить її однакової висоти і ставить на однакове полотно. У рядку теми `width`/`height` усіх видів мають збігатися (якщо ні — попередження в консолі під час `npm run dev`). Номери розставляйте вже на готових картинках.
3. `src/db/tables/guide_sources.ts` — джерела (як у статті; для підручника OpenStax `kind: 'textbook'`).
4. У рядку тесту вкажіть `guide_id` — на результатах тесту з'явиться «← До довідника».
   Сторінка теми: схеми і перелік пов'язані (наведення підсвічує номер), є режим «Сховати назви» для самоперевірки.

**Нова тема** — рядок у `src/db/tables/topics.ts`.

Сторінка «Про проєкт» (`/about/`) сама рахує статті, джерела, метааналізи й питання з бази.

Решта автоматично: кількість питань, карток і хвилин рахується сама, нове з'являється першим, кнопки фільтрів
показують лише теми й рівні, де щось є, пошук шукає за назвою, описом, темою і тегами (`tags`: синоніми, латина, вправи, розмовні назви; кілька слів — у будь-якому порядку), по 6 карток + «Показати ще».
Тест відкривається за адресою `/quiz/?id=<id>`, колода — `/deck/?id=<id>`, стаття — `/article/?id=<id>`, вправа атласу — `/atlas-task/?id=<id>`.
Тест без питань чи колода без карток не показуються.

**Перехід на Supabase:** створити таблиці з тими самими колонками (`src/db/schema.ts`), залити рядки з `src/db/tables`,
картинки — у сховища `quiz-images`, `card-images` і `article-images`, і замінити в `src/db/client.ts` `select` і `fileUrl` на запити до Supabase
(приклади в коментарі файлу). Сторінки й сервіси не змінюються.

## Пов'язані матеріали (навчальне коло)

Унизу кожної сторінки тесту, статті, теми довідника, колоди, вправи атласу і 3D-моделі є блок «Пов'язане», а на екранах результатів (тест, картки, атлас) — панель «що далі». Посилання не прописуються вручну: карта зв'язків будується з таблиць у `src/features/related/related-graph.ts`, тож новий матеріал підхоплюється сам.

- **Сила зв'язку**: прямі посилання в базі (`quizzes.article_id`/`guide_id`, `guide_topics.quiz_id`, `guide_structures.model3d_id`) → спільні анатомічні структури (назви латиною/англійською/українською з `anatomy_terms`, довідника, карток, атласу, 3D) → та сама тема `topic_id` → суміжні теми (`topics.related`) → близький рівень.
- **Слабкий результат** (менше 70%): «Повторіть» з точними місцями — номер структури в довіднику (`#skeleton-femur`), розділ статті (`#section-2`, підбирається за текстом питання), структура в 3D (`/model-3d/<id>/?s=<структура>`), картки й атлас з тими самими структурами.
- **Гарний результат**: «Наступний крок» — складніший тест, 3D, картки, атлас.
- **SEO**: під час збірки `plugins/seo.ts` вписує ті самі посилання в HTML кожної сторінки — внутрішня перелінковка працює без JavaScript.
- Щоб пов'язати нові теми між собою, додайте `related: ['<id теми>']` у `src/db/tables/topics.ts`. Щоб тест вів до конкретних структур, позначайте терміни (`option_terms`, `{{id|форма}}`).

## 3D-моделі

Каталог `/atlas-3d/` (фільтри, пошук, «Мій прогрес»), модель — `/model-3d/?id=<id>` (Three.js), одразу в завдання — `&mode=find`.
Кожна модель — рядок `models3d` (поля каталогу + `files` — файли .glb у сховищі `models`). У файлі кожна кістка чи м'яз — окремий меш з назвою `FMA<id>`/`BP<id>` (BodyParts3D).
`structures3d`: які меші належать структурі, шар `superficial`/`deep`/`bones`, назви UA/латина/EN, початок, прикріплення, функція або опис,
`prompt` для режиму «Знайди м'яз», `source_id` → `anatomy_sources` (розділ підручника OpenStax).
Меш, якого немає в `structures3d`, не показується. Щоб структура потрапила в завдання — допишіть їй `prompt`.
«Усе тіло» не має власного файлу: `files` — файли ділянок (вантажаться по черзі, повтори мешів пропускаються), `includes` — чиї структури брати,
`mirror_files` — для цих файлів домальовується лівий бік (руки й ноги).
Моделі: права нога, плечовий пояс і рука, хребет і тулуб, голова й шия (BodyParts3D, © DBCLS, CC BY 4.0; спрощено, стиснуто meshopt, 0,9–1,2 МБ кожна).

**Швидкість.** Сторінка моделі спершу показує прев'ю — `preview` у `models3d`, картинка з `src/db/storage/model-previews/`
(рендер тієї ж сцени, прозоре тло, обрізано по моделі, висота 1000 px, webp). На зібраних сторінках `<img>` вставляє `plugins/seo.ts`.
three.js (≈170 КБ gzip, окремий чанк `scene`) і .glb вантажаться лише після кнопки «Відкрити 3D-модель», вибору структури в списку
чи вкладки «Знайди м'яз» (`viewer/preload.ts`). На комп'ютері з мишею, без Save-Data і на швидкому з'єднанні все це тихо довантажується
після `load` + `requestIdleCallback`, тож кнопка відкриває модель одразу. На телефоні й планшеті у фоні не вантажиться нічого.
Нову модель додавайте разом із прев'ю: відкрийте її в dev, натисніть кнопку і збережіть `__a3.renderer.domElement` після `__a3.resetView()`.

Статистика «Знайди м'яз» пишеться одразу після кожної відповіді: `find3d_stats` (на кожну структуру: з першої спроби / з помилками / пропущено)
і `model3d_attempts` (підсумок останнього проходження моделі). Обидва сховища синхронізуються з Supabase, як і решта прогресу.

## Шрифти

Inter і Manrope лежать у `src/assets/fonts` (змінна вага, лише кирилиця й латиниця, ліцензія SIL OFL), а не на Google Fonts.
`@font-face` — у `styles/_base.scss`, передзавантаження — `<link rel="preload">` у `components/head/head.html`.
`font-display: optional`: шрифт або є з першого малювання, або сторінка до наступного відкриття лишається на запасному шрифті з підігнаними розмірами — текст ніколи не перемальовується, і сторінка не «смикається».

## Світла і темна тема

Світла тема за замовчуванням, темна (глибока синя, не чорна) вмикається кнопкою з місяцем у шапці. Вибір зберігається в `localStorage` під ключем `bm-theme`, а короткий скрипт у `components/head/head.html` ставить тему ще до першого малювання, щоб сторінка не блимала білим.

- Усі кольори задаються CSS-змінними: світлі значення в `styles/_mixins.scss` (`light-vars`), темні в `styles/_theme.scss`. Новий колір додавайте в обидва місця, а не пишіть hex у стилях компонента.
- Блоки з атласними картинками на білому тлі (флеш-картка, картинка тесту й атласу) лишаються світлими й у темній темі через `@include paper`.
- Перемикач: `components/theme-toggle/theme-toggle.ts`. При зміні теми на `document` летить подія `bm:theme`.

## Прогрес і синхронізація

Результати тестів і атласу, оцінки карток і серія днів зберігаються в `src/storage` (localStorage) і синхронізуються з акаунтом Supabase:

- `local-store.ts` — записи з часом зміни і чергою невідправлених змін; при злитті перемагає новіший запис;
- `remote.ts` — інтерфейс `RemoteAdapter` (`pull` / `push`), `supabase-remote.ts` — реалізація для Supabase;
- `sync.ts` — синхронізує після змін, при поверненні мережі і при поверненні на вкладку.

Після входу `services/auth.service.ts` підключає сервер (`setRemote`), після виходу відключає і стирає локальну копію.

## Supabase (база, акаунти, контент)

Як налаштувати — покроково в [supabase/README.md](supabase/README.md). Коротко:

- `supabase/migrations/` — таблиці й правила доступу; `npm run db:seed` → `supabase/seed.sql` з контентом із `src/db/tables`.
- `.env` (див. `.env.example`): `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `CONTENT_SOURCE=local|supabase`.
- `CONTENT_SOURCE=supabase` — під час збірки контент і SEO-сторінки беруться з бази (`plugins/content.ts`).
- Без змінних Supabase сайт працює як раніше: без акаунтів, контент із `src/db/tables`.

## Ширина сторінок

Ширина вмісту задається в `src/styles/_tokens.scss` змінною `$container` (зараз 1200 px; 1600 px — варіант під екрани 1920, тоді й картинки статті стають праворуч від тексту).
Щоб повернути вужчий варіант, поставте `1200px`.
