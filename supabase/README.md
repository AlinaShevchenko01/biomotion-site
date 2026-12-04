# Підключення Supabase — що зробити самостійно

Код уже готовий: база, правила доступу, вхід через пошту і Google, перенесення прогресу в акаунт,
сторінки «Конфіденційність» і «Умови». Поки змінних Supabase немає, сайт працює як раніше:
без акаунтів, з прогресом лише в браузері. Нижче — кроки, які потребують вашого акаунта.

## 1. Створити проєкт (≈5 хв)

1. Зареєструйтесь на https://supabase.com → **New project**.
2. Назва: `biomotion`. Пароль бази згенеруйте і збережіть у менеджері паролів (у код він не потрібен).
3. Регіон: **Central EU (Frankfurt)** — найближче до України і в межах ЄС.
4. План: Free.

## 2. Створити таблиці

1. У проєкті: **SQL Editor → New query**.
2. Відкрийте файл `supabase/migrations/20261202000000_init.sql`, скопіюйте весь текст, вставте → **Run**.
   Має бути «Success. No rows returned». Запускати лише один раз.

## 3. Перенести контент (тести, статті, довідник…)

1. У папці проєкту виконайте `npm run db:seed` — з'явиться файл `supabase/seed.sql`.
2. **SQL Editor → New query** → вставте вміст `supabase/seed.sql` → **Run**.
3. Перевірка: **Table Editor → quizzes** — там мають бути тести.

Можна запускати повторно: рядки оновлюються за id, нічого не дублюється.

## 4. Ключі для сайту

**Project Settings → API** (або **Data API**): скопіюйте **Project URL** і **anon public** key
(у нових проєктах він називається *publishable key*, починається з `sb_publishable_`).

> Цей ключ публічний за задумом: він видний у коді будь-якого сайту на Supabase.
> Захищають дані правила доступу в базі. **Ключ `service_role` / `secret` нікуди не вставляйте і нікому не надсилайте.**

- **Локально:** скопіюйте `.env.example` у `.env` і вставте обидва значення. Файл `.env` у git не потрапляє.
- **На GitHub:** репозиторій → **Settings → Secrets and variables → Actions → вкладка Variables → New repository variable**:
  - `SUPABASE_URL` — Project URL
  - `SUPABASE_ANON_KEY` — anon / publishable key
  - `CONTENT_SOURCE` = `supabase` — після кроку 3 (тоді сторінки сайту будуються з бази)

## 5. Вхід через пошту

**Authentication → URL Configuration**:
- **Site URL:** `https://alinashevchenko01.github.io/biomotion-site/`
- **Redirect URLs** (Add URL):
  - `https://alinashevchenko01.github.io/biomotion-site/**`
  - `http://localhost:5173/**`

**Authentication → Sign In / Providers → Email**: увімкнено, «Confirm email» — увімкнено.
Мінімальна довжина пароля — 8 (як на сайті).

Безкоштовна пошта Supabase надсилає лише кілька листів на годину. Для реальних користувачів підключіть
власний SMTP (**Authentication → Emails → SMTP Settings**), наприклад Resend або Brevo — мають безкоштовні плани.
Там же можна перекласти тексти листів українською.

## 6. Вхід через Google

1. https://console.cloud.google.com → створіть проєкт → **APIs & Services → OAuth consent screen**:
   тип External, назва BioMotion, ваш email, посилання на `/privacy/` і `/terms/` сайту.
2. **Credentials → Create credentials → OAuth client ID** → Web application.
   - Authorized JavaScript origins: `https://alinashevchenko01.github.io`
   - Authorized redirect URIs: адреса, яку показує Supabase у **Authentication → Providers → Google**
     (виду `https://xxxx.supabase.co/auth/v1/callback`).
3. Client ID і Client Secret вставте в Supabase: **Authentication → Providers → Google** → Enable → Save.

## 7. Перевірити юридичні тексти

Сторінки `/privacy/` і `/terms/` — чернетки без юриста. Перевірте і допишіть:
хто власник сайту (ім'я або ФОП), email для звернень щодо даних.

## Як далі змінювати контент

- Після переходу (`CONTENT_SOURCE=supabase`) головне джерело — база: правте в **Table Editor**,
  потім **Actions → Deploy to GitHub Pages → Run workflow**, щоб сайт перезібрався.
  Сайт також перезбирається сам щопонеділка (і це не дає безкоштовному проєкту «заснути»).
- Чернетка: у таблицях тестів, колод, статей, атласу, 3D і довідника є колонка `published`.
  `false` — запис не з'явиться на сайті.
- Адміністратор: щоб змінювати контент через сайт у майбутньому, поставте собі `is_admin = true`
  у таблиці `profiles` (Table Editor). У самому Table Editor ви й так можете змінювати все.
- Картинки й 3D-моделі лишаються в репозиторії (`src/db/storage`) і роздаються з GitHub Pages:
  це безкоштовно і не витрачає ліміт Supabase (1 ГБ).

## Як влаштовано

- `migrations/20261202000000_init.sql` — таблиці, правила доступу (RLS), профіль при реєстрації, видалення акаунта.
- `migrations/20261206000000_workout_log.sql` — журнал тренувань (/journal/), така сама будова, як інші таблиці прогресу.
- `plugins/content.ts` — під час збірки забирає контент із бази; SEO-сторінки (`plugins/seo.ts`) будуються з нього.
- `src/services/supabase.ts`, `src/services/auth.service.ts` — вхід, реєстрація, вихід. Бібліотека Supabase
  вантажиться лише тим, хто входить або вже увійшов.
- `src/storage/supabase-remote.ts` — обмін прогресом. Перший вхід: прогрес гостя з цього браузера переходить
  в акаунт. Вихід: невідправлене досилається, локальна копія стирається. Прогрес іншого акаунта в браузері
  стирається перед входом.
