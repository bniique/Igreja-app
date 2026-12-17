-- Cole no SQL Editor do Supabase e execute uma vez (pedidos para a mídia + avisos no púlpito).
-- =============================================================================
-- Recap do usuário:
--   • "Pedidos para a Mídia" junta briefing + avisos: tipos festividade, evento e
--     aviso. Líderes e administrativo pedem tudo.
--   • Avisos podem ir para o mural e/ou ser lidos no púlpito.
-- =============================================================================

-- media_requests: tipo do pedido; evento não exige tema/versículo/nomes ----------
alter table public.media_requests
  add column if not exists kind text not null default 'festividade',
  add column if not exists location text,
  add column if not exists publish_on_mural boolean not null default true,
  add column if not exists read_on_pulpit boolean not null default false;

alter table public.media_requests
  drop constraint if exists media_requests_kind_check,
  add constraint media_requests_kind_check check (kind in ('festividade', 'evento')),
  drop constraint if exists media_requests_location_len,
  add constraint media_requests_location_len check (location is null or length(location) <= 200);

alter table public.media_requests
  alter column theme drop not null,
  alter column verse drop not null,
  alter column confirmed_names drop not null,
  drop constraint if exists media_requests_theme_check,
  drop constraint if exists media_requests_verse_check,
  drop constraint if exists media_requests_confirmed_names_check,
  drop constraint if exists media_requests_festividade_fields,
  add constraint media_requests_festividade_fields check (
    kind <> 'festividade' or (
      length(trim(coalesce(theme, ''))) > 0
      and length(trim(coalesce(verse, ''))) > 0
      and length(trim(coalesce(confirmed_names, ''))) > 0
    )
  ),
  drop constraint if exists media_requests_evento_details,
  add constraint media_requests_evento_details check (
    kind <> 'evento' or length(trim(coalesce(notes, ''))) >= 5
  );

drop policy if exists "media_requests: líder cria em seu nome" on public.media_requests;
create policy "media_requests: líder cria em seu nome"
  on public.media_requests for insert to authenticated
  with check (
    requester_id = (select auth.uid())
    and (public.has_role('leader') or public.is_office())
    and status = 'briefing'
    and urgency_accepted is null
    and preview_url is null
    and leader_approved_at is null
  );

-- mural_requests: líderes também pedem; pode ir para o púlpito ------------------
alter table public.mural_requests
  add column if not exists read_on_pulpit boolean not null default false,
  add column if not exists show_on_mural boolean not null default true,
  add column if not exists department text check (department is null or length(department) <= 60);

alter table public.mural_requests
  drop constraint if exists mural_requests_somewhere,
  add constraint mural_requests_somewhere check (show_on_mural or read_on_pulpit);

drop policy if exists "mural_requests: administrativo pede" on public.mural_requests;
drop policy if exists "mural_requests: líder e administrativo pedem" on public.mural_requests;
create policy "mural_requests: líder e administrativo pedem"
  on public.mural_requests for insert to authenticated
  with check (
    (public.is_office() or public.has_role('leader')) and requester_id = (select auth.uid())
    and status = 'pending' and media_note is null and announcement_id is null and handled_by is null
  );

drop policy if exists "posters: administrativo envia aviso" on storage.objects;
create policy "posters: administrativo envia aviso"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'posters' and (storage.foldername(name))[1] = 'avisos' and (public.is_office() or public.has_role('leader')));
drop policy if exists "posters: administrativo lê aviso" on storage.objects;
create policy "posters: administrativo lê aviso"
  on storage.objects for select to authenticated
  using (bucket_id = 'posters' and (storage.foldername(name))[1] = 'avisos' and (public.is_office() or public.has_role('leader')));
drop policy if exists "posters: administrativo apaga aviso" on storage.objects;
create policy "posters: administrativo apaga aviso"
  on storage.objects for delete to authenticated
  using (bucket_id = 'posters' and (storage.foldername(name))[1] = 'avisos' and (public.is_office() or public.has_role('leader')));

-- announcements: mostrar no mural e/ou no púlpito ------------------------------
alter table public.announcements
  add column if not exists show_on_mural boolean not null default true,
  add column if not exists show_on_pulpit boolean not null default false;
alter table public.announcements
  drop constraint if exists announcements_somewhere,
  add constraint announcements_somewhere check (show_on_mural or show_on_pulpit);

-- Avisos que o púlpito lê num dia: com data nos próximos 14 dias, ou sem data
-- publicados nos últimos 14 dias.
create or replace function public.pulpit_announcements(_date date)
returns table (id uuid, title text, description text, event_date date, event_time time, is_festivity boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select a.id, a.title, a.description, a.event_date, a.event_time, a.is_festivity
    from public.announcements a
   where a.show_on_pulpit
     and (
       (a.event_date is not null and a.event_date between _date and _date + 14)
       or (a.event_date is null and a.created_at >= (_date - 14)::timestamptz)
     )
   order by a.event_date nulls first, a.event_time nulls first, a.created_at;
$$;
revoke execute on function public.pulpit_announcements(date) from public, anon;
grant execute on function public.pulpit_announcements(date) to authenticated;

-- Link do QR Code (sem login): mesmos avisos do dia do link.
create or replace function public.pulpit_link_announcements(_token text)
returns table (id uuid, title text, description text, event_date date, event_time time, is_festivity boolean)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  _date date := public.pulpit_link_date(_token);
begin
  return query select * from public.pulpit_announcements(_date);
end;
$$;
revoke execute on function public.pulpit_link_announcements(text) from public;
grant execute on function public.pulpit_link_announcements(text) to anon, authenticated;
