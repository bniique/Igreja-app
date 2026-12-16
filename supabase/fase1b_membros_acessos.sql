-- Cole no SQL Editor do Supabase e execute uma vez (aba Membros e Acessos).
-- =============================================================================
-- Aba "Membros e Acessos" (admin)
-- =============================================================================

-- Lista todos os usuários com e-mail e último acesso (somente admin).
create or replace function public.admin_list_users()
returns table (
  id              uuid,
  full_name       text,
  email           text,
  roles           public.app_role[],
  department      text,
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
    select p.id, p.full_name, u.email::text, p.roles, p.department, p.created_at, u.last_sign_in_at
      from public.profiles p
      join auth.users u on u.id = p.id
     order by lower(p.full_name), u.email;
end;
$$;

revoke execute on function public.admin_list_users() from public, anon;
grant execute on function public.admin_list_users() to authenticated;

-- Reforça a proteção de perfis: além de só admin alterar roles/departamento,
-- o sistema nunca pode ficar sem nenhum administrador.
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
