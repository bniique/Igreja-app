-- Cole no SQL Editor do Supabase e execute uma vez (Cargo + QR Code do púlpito).
-- =============================================================================
-- 1) Cargo eclesiástico (só identificação; não muda permissões)
-- 2) Link/QR Code do púlpito: acesso sem login, só aos visitantes de UM culto
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1) Cargo
-- -----------------------------------------------------------------------------
alter table public.profiles
  add column if not exists church_title text
  check (church_title is null or length(trim(church_title)) between 1 and 40);

-- Somente admin altera roles, departamento e cargo; o sistema nunca fica sem admin.
create or replace function public.protect_profile_privileges()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select auth.uid()) is not null
     and not public.has_role('admin')
     and (new.roles is distinct from old.roles
          or new.department is distinct from old.department
          or new.church_title is distinct from old.church_title) then
    raise exception 'Somente administradores podem alterar acessos, departamento e cargo.'
      using errcode = '42501';
  end if;

  if 'admin' = any (old.roles)
     and not ('admin' = any (new.roles))
     and not exists (
       select 1 from public.profiles p
        where p.id <> old.id and 'admin' = any (p.roles)
     ) then
    raise exception 'O sistema precisa ter pelo menos um administrador.' using errcode = '23514';
  end if;

  return new;
end;
$$;

-- A lista do admin passa a trazer o cargo (muda o tipo de retorno: recria).
drop function if exists public.admin_list_users();

create function public.admin_list_users()
returns table (
  id              uuid,
  full_name       text,
  email           text,
  roles           public.app_role[],
  department      text,
  church_title    text,
  created_at      timestamptz,
  last_sign_in_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.has_role('admin') then
    raise exception 'Apenas administradores podem listar os usuários.' using errcode = '42501';
  end if;

  return query
    select p.id, p.full_name, u.email::text, p.roles, p.department, p.church_title,
           p.created_at, u.last_sign_in_at
      from public.profiles p
      join auth.users u on u.id = p.id
     order by lower(p.full_name), u.email;
end;
$$;

revoke execute on function public.admin_list_users() from public, anon;
grant execute on function public.admin_list_users() to authenticated;

-- -----------------------------------------------------------------------------
-- 2) Links do púlpito
-- -----------------------------------------------------------------------------
create table if not exists public.pulpit_links (
  id           uuid primary key default gen_random_uuid(),
  -- 64 caracteres hexadecimais aleatórios (2 UUIDs v4): impossível de adivinhar
  token        text not null unique
               default replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', ''),
  service_date date not null default public.church_today(),
  -- expira à meia-noite (horário de Brasília) do dia do culto
  expires_at   timestamptz not null
               default ((public.church_today() + 1)::timestamp at time zone 'America/Sao_Paulo'),
  revoked_at   timestamptz,
  created_by   uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at   timestamptz not null default now()
);

create index if not exists pulpit_links_date_idx on public.pulpit_links (service_date) where revoked_at is null;

alter table public.pulpit_links enable row level security;
grant select, insert, update on public.pulpit_links to authenticated;
revoke all on public.pulpit_links from anon;

create policy "pulpit_links: recepção e líderes leem"
  on public.pulpit_links for select to authenticated
  using (public.has_any_role('{reception,leader}'));

create policy "pulpit_links: recepção e líderes criam"
  on public.pulpit_links for insert to authenticated
  with check (
    public.has_any_role('{reception,leader}')
    and created_by = (select auth.uid())
    and service_date = public.church_today()
    and revoked_at is null
  );

create policy "pulpit_links: recepção e líderes cancelam"
  on public.pulpit_links for update to authenticated
  using (public.has_any_role('{reception,leader}'))
  with check (public.has_any_role('{reception,leader}'));

-- Link válido → data do culto; senão erro claro.
create or replace function public.pulpit_link_date(_token text)
returns date
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  _link public.pulpit_links;
begin
  select * into _link from public.pulpit_links where token = _token;
  if not found then
    raise exception 'LINK_INVALIDO' using errcode = 'P0001';
  end if;
  if _link.revoked_at is not null then
    raise exception 'LINK_CANCELADO' using errcode = 'P0001';
  end if;
  if now() >= _link.expires_at then
    raise exception 'LINK_EXPIRADO' using errcode = 'P0001';
  end if;
  return _link.service_date;
end;
$$;

revoke execute on function public.pulpit_link_date(text) from public, anon, authenticated;

-- Visitantes do culto do link (somente os campos que o púlpito lê).
create or replace function public.pulpit_link_visitors(_token text)
returns table (
  id                uuid,
  service_date      date,
  names             text,
  children          text,
  has_congregation  boolean,
  congregation_name text,
  is_invited        boolean,
  invited_by        text,
  city              text,
  presented         boolean,
  created_at        timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  _date date := public.pulpit_link_date(_token);
begin
  return query
    select v.id, v.service_date, v.names, v.children, v.has_congregation, v.congregation_name,
           v.is_invited, v.invited_by, v.city, v.presented, v.created_at
      from public.visitors v
     where v.service_date = _date
     order by v.created_at;
end;
$$;

-- Marca/desmarca "apresentado" — só para visitantes do culto do link.
create or replace function public.pulpit_link_set_presented(_token text, _visitor_id uuid, _presented boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  _date date := public.pulpit_link_date(_token);
begin
  update public.visitors
     set presented = _presented,
         presented_at = case when _presented then now() else null end
   where id = _visitor_id
     and service_date = _date;
  if not found then
    raise exception 'VISITANTE_NAO_ENCONTRADO' using errcode = 'P0002';
  end if;
end;
$$;

revoke execute on function public.pulpit_link_visitors(text) from public;
revoke execute on function public.pulpit_link_set_presented(text, uuid, boolean) from public;
grant execute on function public.pulpit_link_visitors(text) to anon, authenticated;
grant execute on function public.pulpit_link_set_presented(text, uuid, boolean) to anon, authenticated;
