-- =============================================================================
-- Fase 1 — Estrutura principal do banco
-- Sistema Integrado de Gestão e Projeção da Igreja
-- =============================================================================

create extension if not exists pg_trgm with schema extensions;
create extension if not exists btree_gist with schema extensions;
create extension if not exists unaccent with schema extensions;

-- -----------------------------------------------------------------------------
-- Tipos
-- -----------------------------------------------------------------------------
create type public.app_role as enum ('member', 'reception', 'leader', 'media', 'projection', 'admin');

create type public.media_request_status as enum ('briefing', 'in_progress', 'approval', 'delivered');

create type public.media_format as enum (
  'feed_4_5',          -- Feed 4:5
  'stories_9_16',      -- Stories 9:16
  'telao_16_9',        -- Telão 16:9
  'photo_coverage',    -- Cobertura Fotográfica
  'video_recording'    -- Gravação de Vídeo
);

create type public.booking_type as enum ('video', 'photo', 'meeting');
create type public.booking_status as enum ('confirmed', 'cancelled');

create type public.accompaniment_type as enum ('orchestra', 'playback');

create type public.background_category as enum ('louvores', 'harpa', 'biblia', 'avisos', 'visitantes');
create type public.background_media_type as enum ('image', 'video');

create type public.request_status as enum ('pending', 'approved', 'rejected', 'completed');

create type public.day_shift as enum ('manha', 'tarde', 'noite');
create type public.calendar_status as enum ('requested', 'approved', 'rejected');

-- Data "de hoje" no fuso da igreja
create or replace function public.church_today()
returns date
language sql
stable
set search_path = ''
as $$ select (now() at time zone 'America/Sao_Paulo')::date $$;

-- Atualiza updated_at automaticamente
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- profiles
-- -----------------------------------------------------------------------------
create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text not null default '',
  roles       public.app_role[] not null default '{member}',
  department  text,
  created_at  timestamptz not null default now(),
  constraint profiles_roles_not_empty check (cardinality(roles) > 0)
);

-- Cria o perfil automaticamente no cadastro (Supabase Auth)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- -----------------------------------------------------------------------------
-- Helpers de RBAC (admin possui implicitamente todas as roles)
-- -----------------------------------------------------------------------------
create or replace function public.has_role(_role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid())
      and (_role = any (p.roles) or 'admin' = any (p.roles))
  );
$$;

create or replace function public.has_any_role(_roles public.app_role[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid())
      and (p.roles && _roles or 'admin' = any (p.roles))
  );
$$;

-- Usuários comuns não podem alterar as próprias roles/departamento
create or replace function public.protect_profile_privileges()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select auth.uid()) is not null
     and not public.has_role('admin')
     and (new.roles is distinct from old.roles or new.department is distinct from old.department) then
    raise exception 'Somente administradores podem alterar perfis de acesso e departamentos.'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger profiles_protect_privileges
  before update on public.profiles
  for each row execute function public.protect_profile_privileges();

-- -----------------------------------------------------------------------------
-- 4.1 Mural de avisos, festividades e galeria pós-culto
-- -----------------------------------------------------------------------------
create table public.announcements (
  id           uuid primary key default gen_random_uuid(),
  title        text not null check (length(trim(title)) > 0),
  description  text,
  event_date   date,
  event_time   time,
  theme        text,
  preacher     text,
  singers      text,
  poster_url   text,
  is_festivity boolean not null default false,
  gallery_url  text,
  created_by   uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index announcements_event_date_idx on public.announcements (event_date desc);
create trigger announcements_updated_at before update on public.announcements
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 4.2 Briefings da mídia (Kanban)
-- -----------------------------------------------------------------------------
create table public.media_requests (
  id                 uuid primary key default gen_random_uuid(),
  department         text not null check (length(trim(department)) > 0),
  event_name         text not null check (length(trim(event_name)) > 0),
  event_date         date not null,
  event_time         time not null,
  theme              text not null check (length(trim(theme)) > 0),
  verse              text not null check (length(trim(verse)) > 0),
  confirmed_names    text not null check (length(trim(confirmed_names)) > 0),
  formats            public.media_format[] not null check (cardinality(formats) > 0),
  notes              text,
  is_urgent          boolean not null default false,
  urgency_reason     text,
  urgency_accepted   boolean,                 -- null = aguardando avaliação da mídia
  status             public.media_request_status not null default 'briefing',
  preview_url        text,
  final_url          text,
  leader_approved_at timestamptz,
  leader_feedback    text,
  requester_id       uuid not null references public.profiles (id) on delete cascade default auth.uid(),
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  constraint media_requests_urgency_reason check (
    not is_urgent or length(trim(coalesce(urgency_reason, ''))) >= 10
  )
);

create index media_requests_status_idx on public.media_requests (status, event_date);
create index media_requests_requester_idx on public.media_requests (requester_id);
create trigger media_requests_updated_at before update on public.media_requests
  for each row execute function public.set_updated_at();

-- Trava de antecedência de 5 dias (validada também no servidor)
create or replace function public.enforce_media_request_lead_time()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.event_date < public.church_today() then
    raise exception 'A data do evento já passou.' using errcode = '23514';
  end if;
  if not new.is_urgent and new.event_date < public.church_today() + 5 then
    raise exception 'Pedidos com menos de 5 dias de antecedência precisam ser marcados como urgência, com justificativa.'
      using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger media_requests_lead_time
  before insert on public.media_requests
  for each row execute function public.enforce_media_request_lead_time();

-- -----------------------------------------------------------------------------
-- 4.3 Agendamento com a mídia
-- -----------------------------------------------------------------------------
create table public.media_availability (
  id            uuid primary key default gen_random_uuid(),
  weekday       smallint not null check (weekday between 0 and 6),  -- 0 = domingo
  start_time    time not null,
  end_time      time not null,
  slot_minutes  smallint not null default 60 check (slot_minutes between 15 and 240),
  booking_types public.booking_type[] not null default '{video,photo,meeting}',
  is_active     boolean not null default true,
  created_by    uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at    timestamptz not null default now(),
  constraint media_availability_range check (end_time > start_time)
);

create table public.media_bookings (
  id            uuid primary key default gen_random_uuid(),
  booking_type  public.booking_type not null,
  starts_at     timestamptz not null,
  ends_at       timestamptz not null,
  department    text not null check (length(trim(department)) > 0),
  purpose       text not null check (length(trim(purpose)) > 0),
  status        public.booking_status not null default 'confirmed',
  requester_id  uuid not null references public.profiles (id) on delete cascade default auth.uid(),
  created_at    timestamptz not null default now(),
  constraint media_bookings_range check (ends_at > starts_at),
  -- Bloqueio automático de horários já reservados
  constraint media_bookings_no_overlap exclude using gist (
    tstzrange(starts_at, ends_at, '[)') with &&
  ) where (status = 'confirmed')
);

create index media_bookings_starts_idx on public.media_bookings (starts_at);

-- -----------------------------------------------------------------------------
-- 4.4 Recepção de visitantes
-- -----------------------------------------------------------------------------
create table public.congregations (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (length(trim(name)) > 0),
  created_at timestamptz not null default now()
);

create unique index congregations_name_unique on public.congregations (lower(trim(name)));
create index congregations_name_trgm on public.congregations using gin (name extensions.gin_trgm_ops);

create table public.visitors (
  id                uuid primary key default gen_random_uuid(),
  service_date      date not null default public.church_today(),
  names             text not null check (length(trim(names)) > 0),
  has_congregation  boolean not null,
  congregation_name text,
  is_invited        boolean not null,
  invited_by        text,
  city              text,
  presented         boolean not null default false,
  presented_at      timestamptz,
  created_by        uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at        timestamptz not null default now(),
  constraint visitors_congregation check (
    not has_congregation or length(trim(coalesce(congregation_name, ''))) > 0
  ),
  constraint visitors_invited check (
    not is_invited or length(trim(coalesce(invited_by, ''))) > 0
  )
);

create index visitors_service_date_idx on public.visitors (service_date, created_at);

-- Alimenta o autocomplete de congregações
create or replace function public.register_visitor_congregation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.has_congregation and new.congregation_name is not null then
    insert into public.congregations (name)
    values (trim(new.congregation_name))
    on conflict ((lower(trim(name)))) do nothing;
  end if;
  if new.presented and not coalesce(old.presented, false) then
    new.presented_at = now();
  end if;
  return new;
end;
$$;

create trigger visitors_register_congregation
  before insert or update on public.visitors
  for each row execute function public.register_visitor_congregation();

-- -----------------------------------------------------------------------------
-- 5.2 Bíblia (ARC + RVR1960)
-- -----------------------------------------------------------------------------
create table public.bible_verses (
  id            bigint generated always as identity primary key,
  book_order    smallint not null check (book_order between 1 and 66),
  book_abbrev   text not null,
  book_name_pt  text not null,
  book_name_es  text not null,
  chapter       smallint not null check (chapter > 0),
  verse         smallint not null check (verse > 0),
  text_arc_pt   text not null,
  text_rvr_es   text,
  constraint bible_verses_ref_unique unique (book_order, chapter, verse)
);

create index bible_verses_abbrev_idx on public.bible_verses (book_abbrev, chapter, verse);

-- -----------------------------------------------------------------------------
-- 5.3 Harpa Cristã bilíngue
-- -----------------------------------------------------------------------------
create table public.harpa_hymns (
  number      smallint primary key check (number between 1 and 640),
  title_pt    text not null,
  title_es    text,
  verses_pt   jsonb not null default '[]' check (jsonb_typeof(verses_pt) = 'array'),
  verses_es   jsonb check (verses_es is null or jsonb_typeof(verses_es) = 'array'),
  updated_by  uuid references public.profiles (id) on delete set null,
  updated_at  timestamptz not null default now()
);

create index harpa_hymns_title_trgm on public.harpa_hymns using gin (title_pt extensions.gin_trgm_ops);
create trigger harpa_hymns_updated_at before update on public.harpa_hymns
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 4.5 Acervo de letras e roteiro de louvores
-- -----------------------------------------------------------------------------
create table public.songs (
  id            uuid primary key default gen_random_uuid(),
  title         text not null check (length(trim(title)) > 0),
  artist        text,
  lyrics_slides jsonb not null default '[]' check (jsonb_typeof(lyrics_slides) = 'array'),
  created_by    uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create unique index songs_title_artist_unique on public.songs (lower(trim(title)), lower(trim(coalesce(artist, ''))));
create index songs_title_trgm on public.songs using gin (title extensions.gin_trgm_ops);
create trigger songs_updated_at before update on public.songs
  for each row execute function public.set_updated_at();

create table public.service_setlist (
  id                 uuid primary key default gen_random_uuid(),
  service_date       date not null,
  department         text not null check (length(trim(department)) > 0),
  song_id            uuid references public.songs (id) on delete set null,
  harpa_number       smallint references public.harpa_hymns (number) on delete set null,
  custom_title       text,
  accompaniment_type public.accompaniment_type not null,
  playback_url       text,
  order_index        integer not null default 0,
  created_by         uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at         timestamptz not null default now(),
  constraint service_setlist_item check (
    song_id is not null or harpa_number is not null or length(trim(coalesce(custom_title, ''))) > 0
  ),
  constraint service_setlist_playback check (
    accompaniment_type <> 'playback'
    or coalesce(playback_url, '') ~* '^https://([a-z0-9-]+\.)*(youtube\.com|youtu\.be|drive\.google\.com)/'
  )
);

create index service_setlist_date_idx on public.service_setlist (service_date, order_index);

-- -----------------------------------------------------------------------------
-- 5.4 Planos de fundo da projeção
-- -----------------------------------------------------------------------------
create table public.projection_backgrounds (
  id              uuid primary key default gen_random_uuid(),
  title           text not null check (length(trim(title)) > 0),
  category        public.background_category not null,
  media_type      public.background_media_type not null default 'image',
  image_url       text not null,
  overlay_opacity numeric(3, 2) not null default 0.40 check (overlay_opacity between 0 and 1),
  is_default      boolean not null default false,
  is_active       boolean not null default true,
  created_by      uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at      timestamptz not null default now()
);

-- No máximo um fundo padrão por categoria
create unique index projection_backgrounds_one_default
  on public.projection_backgrounds (category) where is_default;

-- -----------------------------------------------------------------------------
-- 4.6 Agenda unificada & solicitações administrativas
-- -----------------------------------------------------------------------------
create table public.calendar_events (
  id            uuid primary key default gen_random_uuid(),
  title         text not null check (length(trim(title)) > 0),
  department    text not null check (length(trim(department)) > 0),
  event_date    date not null,
  shift         public.day_shift not null,
  description   text,
  status        public.calendar_status not null default 'requested',
  requester_id  uuid not null references public.profiles (id) on delete cascade default auth.uid(),
  created_at    timestamptz not null default now()
);

create index calendar_events_date_idx on public.calendar_events (event_date, shift);

-- Conflitos: outro departamento já ocupa a mesma data/turno
create or replace view public.calendar_conflicts
with (security_invoker = true)
as
select a.id as event_id, b.id as conflicting_event_id, a.event_date, a.shift,
       a.department, b.department as conflicting_department
from public.calendar_events a
join public.calendar_events b
  on a.event_date = b.event_date
 and a.shift = b.shift
 and a.id <> b.id
 and lower(a.department) <> lower(b.department)
where a.status <> 'rejected' and b.status <> 'rejected';

create table public.admin_requests (
  id              uuid primary key default gen_random_uuid(),
  requester_id    uuid not null references public.profiles (id) on delete cascade default auth.uid(),
  department      text not null check (length(trim(department)) > 0),
  category        text not null check (length(trim(category)) > 0),
  title           text not null check (length(trim(title)) > 0),
  details         text not null check (length(trim(details)) > 0),
  requested_date  date,
  status          public.request_status not null default 'pending',
  admin_notes     text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create index admin_requests_status_idx on public.admin_requests (status, created_at desc);
create trigger admin_requests_updated_at before update on public.admin_requests
  for each row execute function public.set_updated_at();

-- Histórico de observações / mudanças de status
create table public.admin_request_notes (
  id          uuid primary key default gen_random_uuid(),
  request_id  uuid not null references public.admin_requests (id) on delete cascade,
  author_id   uuid references public.profiles (id) on delete set null default auth.uid(),
  note        text,
  from_status public.request_status,
  to_status   public.request_status,
  created_at  timestamptz not null default now(),
  constraint admin_request_notes_content check (note is not null or to_status is not null)
);

create index admin_request_notes_request_idx on public.admin_request_notes (request_id, created_at);

create or replace function public.log_admin_request_status()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status is distinct from old.status then
    insert into public.admin_request_notes (request_id, author_id, note, from_status, to_status)
    values (new.id, (select auth.uid()), new.admin_notes, old.status, new.status);
  end if;
  return new;
end;
$$;

create trigger admin_requests_log_status
  after update on public.admin_requests
  for each row execute function public.log_admin_request_status();
