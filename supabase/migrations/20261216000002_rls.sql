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
