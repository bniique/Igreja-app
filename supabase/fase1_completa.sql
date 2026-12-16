-- Fase 1 — todas as migrations em um único arquivo (cole no SQL Editor do Supabase e execute uma vez)

-- >>> supabase/migrations/20261216000001_schema.sql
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

-- >>> supabase/migrations/20261216000002_rls.sql
-- =============================================================================
-- Fase 1 — Row Level Security (todas as tabelas)
-- Convenção: has_role(x) é verdadeiro para quem tem a role x OU é admin.
-- =============================================================================

alter table public.profiles               enable row level security;
alter table public.announcements          enable row level security;
alter table public.media_requests         enable row level security;
alter table public.media_availability     enable row level security;
alter table public.media_bookings         enable row level security;
alter table public.congregations          enable row level security;
alter table public.visitors               enable row level security;
alter table public.bible_verses           enable row level security;
alter table public.harpa_hymns            enable row level security;
alter table public.songs                  enable row level security;
alter table public.service_setlist        enable row level security;
alter table public.projection_backgrounds enable row level security;
alter table public.calendar_events        enable row level security;
alter table public.admin_requests         enable row level security;
alter table public.admin_request_notes    enable row level security;

-- Nenhum acesso anônimo: o app exige login em todas as rotas.
revoke all on all tables in schema public from anon;

-- -----------------------------------------------------------------------------
-- profiles
-- -----------------------------------------------------------------------------
create policy "profiles: autenticados leem"
  on public.profiles for select to authenticated using (true);

create policy "profiles: usuário edita o próprio nome"
  on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "profiles: admin edita todos"
  on public.profiles for update to authenticated
  using (public.has_role('admin')) with check (public.has_role('admin'));

-- (inserção apenas via trigger handle_new_user; exclusão via auth.users)

-- -----------------------------------------------------------------------------
-- announcements — todos leem; mídia e admin publicam
-- -----------------------------------------------------------------------------
create policy "announcements: autenticados leem"
  on public.announcements for select to authenticated using (true);

create policy "announcements: mídia/admin inserem"
  on public.announcements for insert to authenticated
  with check (public.has_role('media'));

create policy "announcements: mídia/admin editam"
  on public.announcements for update to authenticated
  using (public.has_role('media')) with check (public.has_role('media'));

create policy "announcements: mídia/admin excluem"
  on public.announcements for delete to authenticated
  using (public.has_role('media'));

-- -----------------------------------------------------------------------------
-- media_requests — líder cria e vê os seus; mídia gerencia o Kanban
-- -----------------------------------------------------------------------------
create policy "media_requests: líder vê os seus, mídia vê todos"
  on public.media_requests for select to authenticated
  using (requester_id = (select auth.uid()) or public.has_role('media'));

create policy "media_requests: líder cria em seu nome"
  on public.media_requests for insert to authenticated
  with check (
    requester_id = (select auth.uid())
    and public.has_role('leader')
    and status = 'briefing'
    and urgency_accepted is null
    and preview_url is null
    and leader_approved_at is null
  );

create policy "media_requests: mídia atualiza"
  on public.media_requests for update to authenticated
  using (public.has_role('media')) with check (public.has_role('media'));

create policy "media_requests: líder exclui enquanto em briefing; mídia sempre"
  on public.media_requests for delete to authenticated
  using (
    (requester_id = (select auth.uid()) and status = 'briefing')
    or public.has_role('media')
  );

-- O líder aprova (ou pede ajustes na) prévia via função, sem acesso de UPDATE amplo
create or replace function public.review_media_preview(_request_id uuid, _approved boolean, _feedback text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.media_requests
     set leader_approved_at = case when _approved then now() else null end,
         leader_feedback    = _feedback,
         status             = case when _approved then status else 'in_progress' end
   where id = _request_id
     and requester_id = (select auth.uid())
     and status = 'approval';
  if not found then
    raise exception 'Pedido não encontrado ou não está aguardando aprovação.' using errcode = 'P0002';
  end if;
end;
$$;

revoke execute on function public.review_media_preview(uuid, boolean, text) from public, anon;
grant execute on function public.review_media_preview(uuid, boolean, text) to authenticated;

-- -----------------------------------------------------------------------------
-- media_availability — todos leem; mídia configura
-- -----------------------------------------------------------------------------
create policy "media_availability: autenticados leem"
  on public.media_availability for select to authenticated using (true);

create policy "media_availability: mídia insere"
  on public.media_availability for insert to authenticated
  with check (public.has_role('media'));

create policy "media_availability: mídia edita"
  on public.media_availability for update to authenticated
  using (public.has_role('media')) with check (public.has_role('media'));

create policy "media_availability: mídia exclui"
  on public.media_availability for delete to authenticated
  using (public.has_role('media'));

-- -----------------------------------------------------------------------------
-- media_bookings — líder agenda em seu nome; mídia gerencia
-- (a leitura de horários ocupados por terceiros é feita pela função abaixo)
-- -----------------------------------------------------------------------------
create policy "media_bookings: dono e mídia leem"
  on public.media_bookings for select to authenticated
  using (requester_id = (select auth.uid()) or public.has_role('media'));

create policy "media_bookings: líder agenda em seu nome"
  on public.media_bookings for insert to authenticated
  with check (
    requester_id = (select auth.uid())
    and public.has_role('leader')
    and status = 'confirmed'
    and starts_at > now()
  );

create policy "media_bookings: dono cancela, mídia edita"
  on public.media_bookings for update to authenticated
  using (requester_id = (select auth.uid()) or public.has_role('media'))
  with check (requester_id = (select auth.uid()) or public.has_role('media'));

-- Horários ocupados (sem expor objetivo/departamento de outros líderes)
create or replace function public.media_busy_slots(_from timestamptz, _to timestamptz)
returns table (starts_at timestamptz, ends_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select b.starts_at, b.ends_at
    from public.media_bookings b
   where b.status = 'confirmed'
     and (select auth.uid()) is not null
     and tstzrange(b.starts_at, b.ends_at, '[)') && tstzrange(_from, _to, '[)')
   order by b.starts_at;
$$;

revoke execute on function public.media_busy_slots(timestamptz, timestamptz) from public, anon;
grant execute on function public.media_busy_slots(timestamptz, timestamptz) to authenticated;

-- -----------------------------------------------------------------------------
-- congregations / visitors — recepção cadastra; púlpito, projeção e líderes leem
-- -----------------------------------------------------------------------------
create policy "congregations: autenticados leem"
  on public.congregations for select to authenticated using (true);

create policy "congregations: admin gerencia"
  on public.congregations for all to authenticated
  using (public.has_role('admin')) with check (public.has_role('admin'));

create policy "visitors: recepção, líderes e projeção leem"
  on public.visitors for select to authenticated
  using (public.has_any_role('{reception,leader,projection}'));

create policy "visitors: recepção cadastra"
  on public.visitors for insert to authenticated
  with check (public.has_role('reception') and presented = false);

create policy "visitors: recepção, púlpito e projeção atualizam"
  on public.visitors for update to authenticated
  using (public.has_any_role('{reception,leader,projection}'))
  with check (public.has_any_role('{reception,leader,projection}'));

create policy "visitors: recepção exclui"
  on public.visitors for delete to authenticated
  using (public.has_role('reception'));

-- -----------------------------------------------------------------------------
-- bible_verses — somente leitura (seed via service role)
-- -----------------------------------------------------------------------------
create policy "bible_verses: autenticados leem"
  on public.bible_verses for select to authenticated using (true);

-- -----------------------------------------------------------------------------
-- harpa_hymns — todos leem; mídia edita/traduz
-- -----------------------------------------------------------------------------
create policy "harpa_hymns: autenticados leem"
  on public.harpa_hymns for select to authenticated using (true);

create policy "harpa_hymns: mídia edita/traduz"
  on public.harpa_hymns for update to authenticated
  using (public.has_role('media')) with check (public.has_role('media'));

-- -----------------------------------------------------------------------------
-- songs — todos leem; líderes e mídia cadastram; mídia edita/exclui
-- -----------------------------------------------------------------------------
create policy "songs: autenticados leem"
  on public.songs for select to authenticated using (true);

create policy "songs: líderes e mídia cadastram"
  on public.songs for insert to authenticated
  with check (public.has_any_role('{leader,media}') and created_by = (select auth.uid()));

create policy "songs: mídia edita"
  on public.songs for update to authenticated
  using (public.has_role('media')) with check (public.has_role('media'));

create policy "songs: mídia exclui"
  on public.songs for delete to authenticated
  using (public.has_role('media'));

-- -----------------------------------------------------------------------------
-- service_setlist — todos leem; líderes enviam; dono ou mídia editam
-- -----------------------------------------------------------------------------
create policy "service_setlist: autenticados leem"
  on public.service_setlist for select to authenticated using (true);

create policy "service_setlist: líderes e mídia enviam"
  on public.service_setlist for insert to authenticated
  with check (public.has_any_role('{leader,media}') and created_by = (select auth.uid()));

create policy "service_setlist: dono ou mídia editam"
  on public.service_setlist for update to authenticated
  using (created_by = (select auth.uid()) or public.has_any_role('{media,projection}'))
  with check (created_by = (select auth.uid()) or public.has_any_role('{media,projection}'));

create policy "service_setlist: dono ou mídia excluem"
  on public.service_setlist for delete to authenticated
  using (created_by = (select auth.uid()) or public.has_role('media'));

-- -----------------------------------------------------------------------------
-- projection_backgrounds — todos leem; mídia gerencia
-- -----------------------------------------------------------------------------
create policy "projection_backgrounds: autenticados leem"
  on public.projection_backgrounds for select to authenticated using (true);

create policy "projection_backgrounds: mídia insere"
  on public.projection_backgrounds for insert to authenticated
  with check (public.has_role('media'));

create policy "projection_backgrounds: mídia edita"
  on public.projection_backgrounds for update to authenticated
  using (public.has_role('media')) with check (public.has_role('media'));

create policy "projection_backgrounds: mídia exclui"
  on public.projection_backgrounds for delete to authenticated
  using (public.has_role('media'));

-- -----------------------------------------------------------------------------
-- calendar_events — todos leem; líderes solicitam; admin aprova
-- -----------------------------------------------------------------------------
create policy "calendar_events: autenticados leem"
  on public.calendar_events for select to authenticated using (true);

create policy "calendar_events: líderes solicitam"
  on public.calendar_events for insert to authenticated
  with check (
    public.has_role('leader')
    and requester_id = (select auth.uid())
    and (status = 'requested' or public.has_role('admin'))
  );

create policy "calendar_events: admin gerencia"
  on public.calendar_events for update to authenticated
  using (public.has_role('admin')) with check (public.has_role('admin'));

create policy "calendar_events: dono cancela pedido; admin exclui"
  on public.calendar_events for delete to authenticated
  using ((requester_id = (select auth.uid()) and status = 'requested') or public.has_role('admin'));

-- -----------------------------------------------------------------------------
-- admin_requests / admin_request_notes
-- -----------------------------------------------------------------------------
create policy "admin_requests: dono e admin leem"
  on public.admin_requests for select to authenticated
  using (requester_id = (select auth.uid()) or public.has_role('admin'));

create policy "admin_requests: líderes abrem"
  on public.admin_requests for insert to authenticated
  with check (
    public.has_role('leader')
    and requester_id = (select auth.uid())
    and status = 'pending'
    and admin_notes is null
  );

create policy "admin_requests: admin atualiza"
  on public.admin_requests for update to authenticated
  using (public.has_role('admin')) with check (public.has_role('admin'));

create policy "admin_request_notes: dono do pedido e admin leem"
  on public.admin_request_notes for select to authenticated
  using (
    public.has_role('admin')
    or exists (
      select 1 from public.admin_requests r
      where r.id = request_id and r.requester_id = (select auth.uid())
    )
  );

create policy "admin_request_notes: dono do pedido e admin comentam"
  on public.admin_request_notes for insert to authenticated
  with check (
    author_id = (select auth.uid())
    and to_status is null
    and (
      public.has_role('admin')
      or exists (
        select 1 from public.admin_requests r
        where r.id = request_id and r.requester_id = (select auth.uid())
      )
    )
  );

-- >>> supabase/migrations/20261216000003_storage_realtime.sql
-- =============================================================================
-- Fase 1 — Storage (buckets + políticas) e Realtime
-- =============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('posters',          'posters',          true,  10485760, array['image/jpeg', 'image/png', 'image/webp']),
  ('media-previews',   'media-previews',   false, 52428800, array['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'application/pdf']),
  ('backgrounds',      'backgrounds',      true,  31457280, array['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/webm'])
on conflict (id) do nothing;

-- posters: público para leitura (compartilhamento no WhatsApp); mídia envia
create policy "posters: mídia envia"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'posters' and public.has_role('media'));
create policy "posters: mídia gerencia"
  on storage.objects for update to authenticated
  using (bucket_id = 'posters' and public.has_role('media'));
create policy "posters: mídia exclui"
  on storage.objects for delete to authenticated
  using (bucket_id = 'posters' and public.has_role('media'));

-- media-previews: pasta = id do media_request; líder dono e mídia leem
create policy "media-previews: mídia envia"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'media-previews' and public.has_role('media'));
create policy "media-previews: mídia exclui"
  on storage.objects for delete to authenticated
  using (bucket_id = 'media-previews' and public.has_role('media'));
create policy "media-previews: dono do pedido e mídia leem"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'media-previews'
    and (
      public.has_role('media')
      or exists (
        select 1 from public.media_requests r
        where r.id::text = (storage.foldername(name))[1]
          and r.requester_id = (select auth.uid())
      )
    )
  );

-- backgrounds: leitura pública (tela de projeção/OBS); mídia gerencia
create policy "backgrounds: mídia envia"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'backgrounds' and public.has_role('media'));
create policy "backgrounds: mídia gerencia"
  on storage.objects for update to authenticated
  using (bucket_id = 'backgrounds' and public.has_role('media'));
create policy "backgrounds: mídia exclui"
  on storage.objects for delete to authenticated
  using (bucket_id = 'backgrounds' and public.has_role('media'));

-- -----------------------------------------------------------------------------
-- Realtime: tabelas que alimentam o púlpito, a projeção e o Kanban
-- -----------------------------------------------------------------------------
alter publication supabase_realtime add table public.visitors;
alter publication supabase_realtime add table public.service_setlist;
alter publication supabase_realtime add table public.media_requests;

-- Canais privados de broadcast da projeção (fallback do BroadcastChannel):
-- tópico "projection:<culto>" — somente projeção/mídia enviam, autenticados escutam.
create policy "realtime: autenticados escutam a projeção"
  on realtime.messages for select to authenticated
  using (realtime.topic() like 'projection:%');

create policy "realtime: operador de projeção transmite"
  on realtime.messages for insert to authenticated
  with check (realtime.topic() like 'projection:%' and public.has_role('projection'));
