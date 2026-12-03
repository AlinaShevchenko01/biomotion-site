-- Навчальний маршрут довідника: порядок тем, як у підручнику, і заголовок блоку структур.
-- Запуск: Supabase → SQL Editor → вставити весь файл → Run (після 20261204000000_exercise_agonist.sql).

alter table public.guide_topics add column if not exists position int;
alter table public.guide_topics add column if not exists structures_title text;
