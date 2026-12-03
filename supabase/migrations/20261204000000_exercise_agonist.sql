-- Роль «Цільові» → «Агоністи»: значення 'target' стає 'agonist' (exercise_muscles.role).
-- Запуск: Supabase → SQL Editor → вставити весь файл → Run (після 20261203000000_exercises.sql).
-- Для нової бази не потрібен: 20261203000000_exercises.sql уже створює таблицю з 'agonist'.

do $$
declare
  c text;
begin
  -- Знімаємо стару перевірку ролі, хоч би як її назвала база
  for c in
    select conname from pg_constraint
    where conrelid = 'public.exercise_muscles'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) like '%role%'
  loop
    execute format('alter table public.exercise_muscles drop constraint %I', c);
  end loop;
end
$$;

update public.exercise_muscles set role = 'agonist' where role = 'target';

alter table public.exercise_muscles
  add constraint exercise_muscles_role_check
  check (role in ('agonist', 'synergist', 'stabilizer'));
