-- Cole no SQL Editor do Supabase e execute uma vez (Agenda + acesso Pastor).
-- =============================================================================
-- Agenda com eventos reservados por departamento + acesso "Pastor" (vê tudo, não altera)
-- Obs.: o novo valor do enum é comparado como texto nesta migration, porque o
-- Postgres não permite usar um valor de enum recém-criado na mesma transação.
-- =============================================================================

alter type public.app_role add value if not exists 'pastor';

-- Departamentos de cada pessoa (slugs de src/lib/departments.ts). Só admin altera.
alter table public.profiles add column if not exists departments text[] not null default '{}';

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
          or new.departments is distinct from old.departments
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

-- Admin ou pastor: enxergam tudo (inclusive eventos reservados e pedidos pendentes).
create or replace function public.can_see_everything()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
     where p.id = (select auth.uid())
       and ('admin' = any (p.roles::text[]) or 'pastor' = any (p.roles::text[]))
  );
$$;

create or replace function public.my_departments()
returns text[]
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select p.departments from public.profiles p where p.id = (select auth.uid())), '{}');
$$;

revoke execute on function public.can_see_everything(), public.my_departments() from public, anon;
grant execute on function public.can_see_everything(), public.my_departments() to authenticated;

-- Lista do admin traz os departamentos
drop function if exists public.admin_list_users();
create function public.admin_list_users()
returns table (
  id              uuid,
  full_name       text,
  email           text,
  roles           public.app_role[],
  department      text,
  departments     text[],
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
    select p.id, p.full_name, u.email::text, p.roles, p.department, p.departments, p.church_title,
           p.created_at, u.last_sign_in_at
      from public.profiles p
      join auth.users u on u.id = p.id
     order by lower(p.full_name), u.email;
end;
$$;
revoke execute on function public.admin_list_users() from public, anon;
grant execute on function public.admin_list_users() to authenticated;

-- -----------------------------------------------------------------------------
-- Eventos da agenda: visibilidade e revisão do admin
-- -----------------------------------------------------------------------------
alter table public.calendar_events
  add column if not exists start_time  time,
  add column if not exists visibility  text not null default 'all',
  add column if not exists visible_to  text[] not null default '{}',
  add column if not exists admin_note  text,
  add column if not exists reviewed_by uuid references public.profiles (id) on delete set null,
  add column if not exists reviewed_at timestamptz,
  add column if not exists updated_at  timestamptz not null default now();

alter table public.calendar_events
  drop constraint if exists calendar_events_visibility_check,
  add constraint calendar_events_visibility_check check (
    visibility in ('all', 'departments')
    and (visibility = 'all' or cardinality(visible_to) > 0)
  ),
  drop constraint if exists calendar_events_lengths,
  add constraint calendar_events_lengths check (
    length(title) <= 120 and length(department) <= 60
    and (description is null or length(description) <= 1000)
    and (admin_note is null or length(admin_note) <= 500)
  );

drop trigger if exists calendar_events_updated_at on public.calendar_events;
create trigger calendar_events_updated_at before update on public.calendar_events
  for each row execute function public.set_updated_at();

drop policy if exists "calendar_events: autenticados leem" on public.calendar_events;
drop policy if exists "calendar_events: quem pode ver lê" on public.calendar_events;
create policy "calendar_events: quem pode ver lê"
  on public.calendar_events for select to authenticated
  using (
    public.can_see_everything()
    or requester_id = (select auth.uid())
    or (status = 'approved' and (visibility = 'all' or visible_to && public.my_departments()))
  );

drop policy if exists "calendar_events: líderes solicitam" on public.calendar_events;
create policy "calendar_events: líderes solicitam"
  on public.calendar_events for insert to authenticated
  with check (
    public.has_role('leader')
    and requester_id = (select auth.uid())
    and (status = 'requested' or public.has_role('admin'))
  );

-- Somente o admin altera ou exclui (o líder fala com a administração).
drop policy if exists "calendar_events: dono cancela pedido; admin exclui" on public.calendar_events;
drop policy if exists "calendar_events: admin exclui" on public.calendar_events;
create policy "calendar_events: admin exclui"
  on public.calendar_events for delete to authenticated
  using (public.has_role('admin'));

-- Pastor também acompanha os visitantes (Visão de Púlpito)
drop policy if exists "visitors: pastor lê" on public.visitors;
create policy "visitors: pastor lê"
  on public.visitors for select to authenticated
  using (public.can_see_everything());

-- Pastor também pode marcar visitantes como apresentados (Visão de Púlpito)
drop policy if exists "visitors: pastor marca apresentado" on public.visitors;
create policy "visitors: pastor marca apresentado"
  on public.visitors for update to authenticated
  using (public.can_see_everything()) with check (public.can_see_everything());
