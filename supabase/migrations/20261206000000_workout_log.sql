-- Журнал тренувань (кабінет → /journal/): таблиця така сама, як інші таблиці прогресу (див. 20261202000000_init.sql).
--   id   — id тренування в браузері (w-…)
--   data — тренування: дата, назва, вправи з підходами (формат — src/services/journal.service.ts)
-- Видалене тренування не стирається, а позначається data.deleted = true, щоб видалення дійшло на всі пристрої.
-- Запуск: Supabase → SQL Editor → вставити весь файл → Run (після 20261205000000_guide_steps.sql).

create table if not exists public.workout_log (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null check (char_length(id) <= 200),
  data jsonb not null check (octet_length(data::text) <= 20000),
  updated_at timestamptz not null,
  synced_at timestamptz not null default clock_timestamp(),
  primary key (user_id, id)
);

create index if not exists workout_log_user_id_synced_at_idx on public.workout_log (user_id, synced_at);
alter table public.workout_log enable row level security;
grant select, insert, update, delete on public.workout_log to authenticated;

drop policy if exists "Лише свої записи" on public.workout_log;
create policy "Лише свої записи" on public.workout_log for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

drop trigger if exists before_write on public.workout_log;
create trigger before_write before insert or update on public.workout_log
  for each row execute function public.progress_before_write();
