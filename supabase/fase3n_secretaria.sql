-- Cole no SQL Editor do Supabase e execute uma vez (Fale com a Secretaria).
-- =============================================================================
-- "Fale com a Secretaria": qualquer pessoa logada manda mensagem ao
-- administrativo, identificando-se com nome e telefone (obrigatórios).
-- O telefone também fica salvo no perfil para preencher da próxima vez.
-- =============================================================================

alter table public.profiles
  add column if not exists phone text check (phone is null or phone ~ '^[0-9]{10,13}$');

create table if not exists public.secretary_messages (
  id            uuid primary key default gen_random_uuid(),
  requester_id  uuid not null references public.profiles (id) on delete cascade default auth.uid(),
  full_name     text not null check (length(trim(full_name)) between 2 and 120),
  phone         text not null check (phone ~ '^[0-9]{10,13}$'),
  topic         text not null check (length(topic) between 2 and 60),
  message       text not null check (length(trim(message)) between 5 and 2000),
  status        text not null default 'open' check (status in ('open', 'answered', 'closed')),
  reply         text check (reply is null or length(reply) <= 2000),
  replied_by    uuid references public.profiles (id) on delete set null,
  replied_at    timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index if not exists secretary_messages_status_idx on public.secretary_messages (status, created_at desc);
create index if not exists secretary_messages_requester_idx on public.secretary_messages (requester_id, created_at desc);
drop trigger if exists secretary_messages_updated_at on public.secretary_messages;
create trigger secretary_messages_updated_at before update on public.secretary_messages
  for each row execute function public.set_updated_at();

alter table public.secretary_messages enable row level security;
grant select, insert, update, delete on public.secretary_messages to authenticated;

drop policy if exists "secretary_messages: quem mandou, administrativo e pastor leem" on public.secretary_messages;
create policy "secretary_messages: quem mandou, administrativo e pastor leem"
  on public.secretary_messages for select to authenticated
  using (requester_id = (select auth.uid()) or public.is_office() or public.can_see_everything());

drop policy if exists "secretary_messages: todos enviam" on public.secretary_messages;
create policy "secretary_messages: todos enviam"
  on public.secretary_messages for insert to authenticated
  with check (
    requester_id = (select auth.uid())
    and status = 'open' and reply is null and replied_by is null and replied_at is null
  );

drop policy if exists "secretary_messages: administrativo responde" on public.secretary_messages;
create policy "secretary_messages: administrativo responde"
  on public.secretary_messages for update to authenticated
  using (public.is_office()) with check (public.is_office());

drop policy if exists "secretary_messages: quem mandou apaga aberta" on public.secretary_messages;
create policy "secretary_messages: quem mandou apaga aberta"
  on public.secretary_messages for delete to authenticated
  using ((requester_id = (select auth.uid()) and status = 'open') or public.is_office());
