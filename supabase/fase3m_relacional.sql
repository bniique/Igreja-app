-- Cole no SQL Editor do Supabase e execute uma vez (agenda volta p/ mídia; avisos p/ mural; novos convertidos).
-- =============================================================================
-- Ajuste de papéis (decisão do usuário):
--   • Agenda, choques de data e cultos fixos voltam para a MÍDIA.
--   • Administrativo da igreja (office) cuida do relacionamento com a igreja:
--       - pede avisos para a mídia postar no mural (mural_requests)
--       - responde dúvidas/solicitações (admin_requests, já feito na 017)
--       - cadastra e acompanha os novos convertidos (new_converts)
-- =============================================================================

-- Agenda → mídia ---------------------------------------------------------------
drop policy if exists "calendar_events: quem pode ver lê" on public.calendar_events;
create policy "calendar_events: quem pode ver lê"
  on public.calendar_events for select to authenticated
  using (
    public.can_see_everything()
    or public.has_role('media')
    or requester_id = (select auth.uid())
    or (status = 'approved' and (visibility = 'all' or visible_to && public.my_departments()))
  );

drop policy if exists "calendar_events: administrativo ou quem criou altera" on public.calendar_events;
drop policy if exists "calendar_events: mídia ou quem criou altera" on public.calendar_events;
create policy "calendar_events: mídia ou quem criou altera"
  on public.calendar_events for update to authenticated
  using (public.has_role('media') or (requester_id = (select auth.uid()) and public.has_role('leader')))
  with check (
    public.has_role('media')
    or (requester_id = (select auth.uid()) and public.has_role('leader') and status = 'approved')
  );

drop policy if exists "calendar_events: administrativo ou quem criou exclui" on public.calendar_events;
drop policy if exists "calendar_events: mídia ou quem criou exclui" on public.calendar_events;
create policy "calendar_events: mídia ou quem criou exclui"
  on public.calendar_events for delete to authenticated
  using (public.has_role('media') or (requester_id = (select auth.uid()) and public.has_role('leader')));

-- Cultos fixos → mídia -----------------------------------------------------------
drop policy if exists "service_schedules: administrativo gerencia" on public.service_schedules;
drop policy if exists "service_schedules: mídia gerencia" on public.service_schedules;
create policy "service_schedules: mídia gerencia"
  on public.service_schedules for all to authenticated
  using (public.has_role('media')) with check (public.has_role('media'));

drop policy if exists "posters: administrativo envia banner" on storage.objects;
drop policy if exists "posters: administrativo lê banner" on storage.objects;
drop policy if exists "posters: administrativo apaga banner" on storage.objects;

-- Imagem anexada ao pedido de aviso: administrativo envia em posters/avisos/
drop policy if exists "posters: administrativo envia aviso" on storage.objects;
create policy "posters: administrativo envia aviso"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'posters' and (storage.foldername(name))[1] = 'avisos' and public.is_office());
drop policy if exists "posters: administrativo lê aviso" on storage.objects;
create policy "posters: administrativo lê aviso"
  on storage.objects for select to authenticated
  using (bucket_id = 'posters' and (storage.foldername(name))[1] = 'avisos' and public.is_office());
drop policy if exists "posters: administrativo apaga aviso" on storage.objects;
create policy "posters: administrativo apaga aviso"
  on storage.objects for delete to authenticated
  using (bucket_id = 'posters' and (storage.foldername(name))[1] = 'avisos' and public.is_office());

-- Pedidos de aviso para o mural ---------------------------------------------------
create table if not exists public.mural_requests (
  id              uuid primary key default gen_random_uuid(),
  title           text not null check (length(trim(title)) between 3 and 120),
  details         text not null check (length(trim(details)) between 5 and 2000),
  event_date      date,
  event_time      time,
  image_url       text check (image_url is null or (image_url ~* '^https://' and length(image_url) <= 500)),
  status          text not null default 'pending' check (status in ('pending', 'published', 'dismissed')),
  media_note      text check (media_note is null or length(media_note) <= 500),
  announcement_id uuid references public.announcements (id) on delete set null,
  requester_id    uuid not null references public.profiles (id) on delete cascade default auth.uid(),
  handled_by      uuid references public.profiles (id) on delete set null,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  constraint mural_requests_time_needs_date check (event_time is null or event_date is not null)
);
create index if not exists mural_requests_status_idx on public.mural_requests (status, created_at desc);
drop trigger if exists mural_requests_updated_at on public.mural_requests;
create trigger mural_requests_updated_at before update on public.mural_requests
  for each row execute function public.set_updated_at();

alter table public.mural_requests enable row level security;
grant select, insert, update, delete on public.mural_requests to authenticated;

drop policy if exists "mural_requests: quem pediu, mídia e pastor leem" on public.mural_requests;
create policy "mural_requests: quem pediu, mídia e pastor leem"
  on public.mural_requests for select to authenticated
  using (requester_id = (select auth.uid()) or public.has_role('media') or public.can_see_everything() or public.is_office());

drop policy if exists "mural_requests: administrativo pede" on public.mural_requests;
create policy "mural_requests: administrativo pede"
  on public.mural_requests for insert to authenticated
  with check (
    public.is_office() and requester_id = (select auth.uid())
    and status = 'pending' and media_note is null and announcement_id is null and handled_by is null
  );

drop policy if exists "mural_requests: mídia atende" on public.mural_requests;
create policy "mural_requests: mídia atende"
  on public.mural_requests for update to authenticated
  using (public.has_role('media')) with check (public.has_role('media'));

drop policy if exists "mural_requests: quem pediu cancela pendente" on public.mural_requests;
create policy "mural_requests: quem pediu cancela pendente"
  on public.mural_requests for delete to authenticated
  using ((requester_id = (select auth.uid()) and status = 'pending') or public.has_role('admin'));

-- Novos convertidos ---------------------------------------------------------------
create table if not exists public.new_converts (
  id              uuid primary key default gen_random_uuid(),
  service_date    date not null default public.church_today(),
  full_name       text not null check (length(trim(full_name)) between 2 and 120),
  phone           text check (phone is null or phone ~ '^[0-9]{10,13}$'),
  decision        text not null default 'accepted' check (decision in ('accepted', 'reconciled')),
  neighborhood    text check (neighborhood is null or length(neighborhood) <= 80),
  city            text check (city is null or length(city) <= 80),
  wants_visit     boolean not null default false,
  prayer_request  text check (prayer_request is null or length(prayer_request) <= 1000),
  status          text not null default 'new' check (status in ('new', 'following', 'integrated', 'no_contact')),
  followup_notes  text check (followup_notes is null or length(followup_notes) <= 2000),
  registered_by   uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index if not exists new_converts_date_idx on public.new_converts (service_date desc);
drop trigger if exists new_converts_updated_at on public.new_converts;
create trigger new_converts_updated_at before update on public.new_converts
  for each row execute function public.set_updated_at();

alter table public.new_converts enable row level security;
grant select, insert, update, delete on public.new_converts to authenticated;

-- Dados pessoais: só administrativo (e pastor, só leitura) enxergam a lista.
drop policy if exists "new_converts: administrativo e pastor leem" on public.new_converts;
create policy "new_converts: administrativo e pastor leem"
  on public.new_converts for select to authenticated
  using (public.is_office() or public.can_see_everything());

-- Recepção e pastor também cadastram no fim do culto (sem ver a lista).
drop policy if exists "new_converts: cadastram" on public.new_converts;
create policy "new_converts: cadastram"
  on public.new_converts for insert to authenticated
  with check (
    (public.is_office() or public.has_role('reception') or public.can_see_everything())
    and registered_by = (select auth.uid())
    and service_date <= public.church_today()
  );

drop policy if exists "new_converts: administrativo acompanha" on public.new_converts;
create policy "new_converts: administrativo acompanha"
  on public.new_converts for update to authenticated
  using (public.is_office()) with check (public.is_office());

drop policy if exists "new_converts: administrativo exclui" on public.new_converts;
create policy "new_converts: administrativo exclui"
  on public.new_converts for delete to authenticated
  using (public.is_office());
