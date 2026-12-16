-- Cole no SQL Editor do Supabase e execute uma vez (Cultos fixos e banners).
-- =============================================================================
-- Cultos fixos e seus banners
--   service_schedules       → a programação fixa (dia da semana, horário, banner padrão)
--   service_banner_changes  → trocas: "só esse dia" (ou culto cancelado) e "daqui pra frente"
-- =============================================================================

create table if not exists public.service_schedules (
  id            uuid primary key default gen_random_uuid(),
  name          text not null check (length(trim(name)) between 3 and 80),
  department    text check (department is null or department ~ '^[a-z0-9-]{2,40}$'),
  weekday       smallint not null check (weekday between 0 and 6),          -- 0 = domingo
  week_of_month smallint check (week_of_month between 1 and 5),             -- null = toda semana; 3 = 3º do mês
  start_time    time not null,
  banner_url    text check (banner_url is null or banner_url ~* '^(https://|/banners/)'),
  description   text check (description is null or length(description) <= 500),
  active        boolean not null default true,
  sort          smallint not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create unique index if not exists service_schedules_name_key on public.service_schedules (lower(trim(name)));
drop trigger if exists service_schedules_updated_at on public.service_schedules;
create trigger service_schedules_updated_at before update on public.service_schedules
  for each row execute function public.set_updated_at();

create table if not exists public.service_banner_changes (
  id            uuid primary key default gen_random_uuid(),
  schedule_id   uuid not null references public.service_schedules (id) on delete cascade,
  starts_on     date not null,
  only_that_day boolean not null,
  banner_url    text check (banner_url is null or banner_url ~* '^https://'),
  cancelled     boolean not null default false,
  note          text check (note is null or length(note) <= 200),
  created_by    uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at    timestamptz not null default now(),
  constraint service_banner_changes_cancel_only_day check (not cancelled or only_that_day),
  constraint service_banner_changes_needs_banner check (cancelled or banner_url is not null),
  constraint service_banner_changes_unique unique (schedule_id, starts_on, only_that_day)
);

create index if not exists service_banner_changes_lookup on public.service_banner_changes (schedule_id, starts_on);

-- RLS: todos os logados leem; admin mantém a programação; mídia troca banners.
alter table public.service_schedules      enable row level security;
alter table public.service_banner_changes enable row level security;

drop policy if exists "service_schedules: autenticados leem" on public.service_schedules;
create policy "service_schedules: autenticados leem"
  on public.service_schedules for select to authenticated using (true);
drop policy if exists "service_schedules: admin gerencia" on public.service_schedules;
create policy "service_schedules: admin gerencia"
  on public.service_schedules for all to authenticated
  using (public.has_role('admin')) with check (public.has_role('admin'));

drop policy if exists "service_banner_changes: autenticados leem" on public.service_banner_changes;
create policy "service_banner_changes: autenticados leem"
  on public.service_banner_changes for select to authenticated using (true);
drop policy if exists "service_banner_changes: mídia insere" on public.service_banner_changes;
create policy "service_banner_changes: mídia insere"
  on public.service_banner_changes for insert to authenticated with check (public.has_role('media'));
drop policy if exists "service_banner_changes: mídia edita" on public.service_banner_changes;
create policy "service_banner_changes: mídia edita"
  on public.service_banner_changes for update to authenticated
  using (public.has_role('media')) with check (public.has_role('media'));
drop policy if exists "service_banner_changes: mídia exclui" on public.service_banner_changes;
create policy "service_banner_changes: mídia exclui"
  on public.service_banner_changes for delete to authenticated using (public.has_role('media'));

revoke all on public.service_schedules, public.service_banner_changes from anon;
grant select, insert, update, delete on public.service_schedules, public.service_banner_changes to authenticated;

-- Departamento (logo) nos avisos do mural
alter table public.announcements add column if not exists department text;
alter table public.announcements drop constraint if exists announcements_department_slug;
alter table public.announcements add constraint announcements_department_slug
  check (department is null or department ~ '^[a-z0-9-]{2,40}$');

-- Programação atual da igreja
insert into public.service_schedules (name, department, weekday, week_of_month, start_time, banner_url, sort) values
  ('Escola Bíblica Dominical', null,     0, null, '09:00', '/banners/ebd.jpg',               1),
  ('Culto da Família',         null,     0, null, '18:00', '/banners/culto-da-familia.jpg',  2),
  ('Culto de Doutrina',        null,     2, null, '19:30', '/banners/culto-de-doutrina.jpg', 3),
  ('Círculo de Oração',        'ufadeb', 6, null, '08:00', '/banners/circulo-de-oracao.jpg', 4),
  ('Santa Ceia',               null,     6, 3,    '19:00', '/banners/santa-ceia.jpg',        5)
on conflict do nothing;
