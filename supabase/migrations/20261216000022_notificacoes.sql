-- =============================================================================
-- Notificações no celular (Web Push).
-- - push_subscriptions: cada aparelho que ativou as notificações (o dono gerencia).
-- - push_config: chave pública VAPID + hash do "token de envio" (derivado da chave
--   privada, que fica só na Vercel). Ninguém lê a tabela direto: só por funções.
-- - push_targets(): o servidor do app, provando que tem a chave privada, recebe
--   os aparelhos de quem deve ser avisado.
-- =============================================================================

create table if not exists public.push_subscriptions (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles (id) on delete cascade default auth.uid(),
  endpoint    text not null unique check (endpoint like 'https://%' and length(endpoint) <= 1000),
  p256dh      text not null check (length(p256dh) between 20 and 200),
  auth        text not null check (length(auth) between 10 and 100),
  user_agent  text check (length(user_agent) <= 300),
  created_at  timestamptz not null default now()
);
create index if not exists push_subscriptions_user on public.push_subscriptions (user_id);

alter table public.push_subscriptions enable row level security;

drop policy if exists "push_subscriptions: dono lê" on public.push_subscriptions;
create policy "push_subscriptions: dono lê"
  on public.push_subscriptions for select to authenticated
  using (user_id = auth.uid());

drop policy if exists "push_subscriptions: dono apaga" on public.push_subscriptions;
create policy "push_subscriptions: dono apaga"
  on public.push_subscriptions for delete to authenticated
  using (user_id = auth.uid());

grant select, delete on public.push_subscriptions to authenticated;

create table if not exists public.push_config (
  id          int primary key default 1 check (id = 1),
  public_key  text not null check (length(public_key) between 40 and 200),
  token_hash  text not null check (token_hash ~ '^[0-9a-f]{64}$'),
  updated_at  timestamptz not null default now()
);
-- RLS ligado e nenhuma policy: só as funções abaixo acessam.
alter table public.push_config enable row level security;
revoke all on public.push_config from anon, authenticated;

-- Aparelho ativa as notificações (se o aparelho já era de outra pessoa, passa a ser de quem está logado).
create or replace function public.push_subscribe(_endpoint text, _p256dh text, _auth text, _user_agent text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Faça login.' using errcode = '42501';
  end if;
  insert into public.push_subscriptions (user_id, endpoint, p256dh, auth, user_agent)
  values (auth.uid(), _endpoint, _p256dh, _auth, left(_user_agent, 300))
  on conflict (endpoint) do update
    set user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth,
        user_agent = excluded.user_agent, created_at = now();
end;
$$;
revoke execute on function public.push_subscribe(text, text, text, text) from public, anon;
grant execute on function public.push_subscribe(text, text, text, text) to authenticated;

-- Chave pública (vai para o navegador; não é segredo).
create or replace function public.push_public_key()
returns text
language sql
stable
security definer
set search_path = ''
as $$ select public_key from public.push_config where id = 1 $$;
revoke execute on function public.push_public_key() from public, anon;
grant execute on function public.push_public_key() to authenticated;

-- Admin grava as chaves novas. Trocar a chave invalida os aparelhos antigos.
create or replace function public.push_setup(_public_key text, _token_hash text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.has_role('admin') then
    raise exception 'Somente o admin do app configura as notificações.' using errcode = '42501';
  end if;
  if exists (select 1 from public.push_config where id = 1 and public_key <> _public_key) then
    delete from public.push_subscriptions;
  end if;
  insert into public.push_config (id, public_key, token_hash, updated_at)
  values (1, _public_key, _token_hash, now())
  on conflict (id) do update set public_key = excluded.public_key, token_hash = excluded.token_hash, updated_at = now();
end;
$$;
revoke execute on function public.push_setup(text, text) from public, anon;
grant execute on function public.push_setup(text, text) to authenticated;

create or replace function public.push_token_ok(_token text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select token_hash = encode(sha256(convert_to(coalesce(_token, ''), 'UTF8')), 'hex') from public.push_config where id = 1),
    false)
$$;
revoke execute on function public.push_token_ok(text) from public, anon;
grant execute on function public.push_token_ok(text) to authenticated;

-- Aparelhos de quem tem alguma das roles (exatamente, sem contar admin como "todas")
-- ou está na lista de usuários. Só responde a quem tem o token de envio.
create or replace function public.push_targets(_token text, _roles text[], _users uuid[], _exclude uuid default null)
returns table (endpoint text, p256dh text, auth text)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.push_token_ok(_token) then
    raise exception 'Token de envio inválido.' using errcode = '42501';
  end if;
  return query
    select s.endpoint, s.p256dh, s.auth
      from public.push_subscriptions s
      join public.profiles p on p.id = s.user_id
     where (p.roles::text[] && coalesce(_roles, '{}') or s.user_id = any (coalesce(_users, '{}')))
       and (_exclude is null or s.user_id <> _exclude);
end;
$$;
revoke execute on function public.push_targets(text, text[], uuid[], uuid) from public, anon;
grant execute on function public.push_targets(text, text[], uuid[], uuid) to authenticated;

-- Aparelho que não existe mais (o serviço de push respondeu 404/410).
create or replace function public.push_forget(_token text, _endpoint text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.push_token_ok(_token) then
    raise exception 'Token de envio inválido.' using errcode = '42501';
  end if;
  delete from public.push_subscriptions where endpoint = _endpoint;
end;
$$;
revoke execute on function public.push_forget(text, text) from public, anon;
grant execute on function public.push_forget(text, text) to authenticated;

-- Quantos outros eventos caem no mesmo dia e turno (para avisar a mídia de choque).
-- Só quem criou o evento ou a mídia pergunta; devolve só o número (não mostra eventos reservados).
create or replace function public.calendar_clash_count(_event_id uuid)
returns int
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  _ev public.calendar_events;
begin
  select * into _ev from public.calendar_events where id = _event_id;
  if not found then
    return 0;
  end if;
  if _ev.requester_id <> auth.uid() and not public.has_role('media') then
    raise exception 'Sem permissão.' using errcode = '42501';
  end if;
  return (
    select count(*)::int from public.calendar_events o
     where o.id <> _ev.id and o.event_date = _ev.event_date and o.shift = _ev.shift and o.status <> 'rejected'
  );
end;
$$;
revoke execute on function public.calendar_clash_count(uuid) from public, anon;
grant execute on function public.calendar_clash_count(uuid) to authenticated;
