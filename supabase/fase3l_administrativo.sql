-- Cole no SQL Editor do Supabase e execute uma vez (acesso Administrativo da igreja).
-- =============================================================================
-- Acesso "Administrativo da igreja" (role office): secretaria/tesouraria.
-- Separa o admin do APP (dá acessos) de quem cuida da administração da igreja:
--   • responde as solicitações administrativas dos líderes
--   • vê todos os eventos da agenda, recebe o alerta de choque, altera/exclui
--   • mantém os cultos fixos (com banner padrão)
-- O valor novo do enum é comparado como texto (não pode ser usado na mesma transação).
-- =============================================================================

alter type public.app_role add value if not exists 'office';

create or replace function public.is_office()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
     where p.id = (select auth.uid())
       and ('admin' = any (p.roles::text[]) or 'office' = any (p.roles::text[]))
  );
$$;
revoke execute on function public.is_office() from public, anon;
grant execute on function public.is_office() to authenticated;

-- Solicitações administrativas ------------------------------------------------
drop policy if exists "admin_requests: dono e admin leem" on public.admin_requests;
create policy "admin_requests: dono e administrativo leem"
  on public.admin_requests for select to authenticated
  using (requester_id = (select auth.uid()) or public.is_office());

drop policy if exists "admin_requests: admin atualiza" on public.admin_requests;
create policy "admin_requests: administrativo atualiza"
  on public.admin_requests for update to authenticated
  using (public.is_office()) with check (public.is_office());

drop policy if exists "admin_request_notes: dono do pedido e admin leem" on public.admin_request_notes;
create policy "admin_request_notes: dono do pedido e administrativo leem"
  on public.admin_request_notes for select to authenticated
  using (
    public.is_office()
    or exists (select 1 from public.admin_requests r where r.id = request_id and r.requester_id = (select auth.uid()))
  );

drop policy if exists "admin_request_notes: dono do pedido e admin comentam" on public.admin_request_notes;
create policy "admin_request_notes: dono do pedido e administrativo comentam"
  on public.admin_request_notes for insert to authenticated
  with check (
    author_id = (select auth.uid())
    and to_status is null
    and (
      public.is_office()
      or exists (select 1 from public.admin_requests r where r.id = request_id and r.requester_id = (select auth.uid()))
    )
  );

-- Agenda -----------------------------------------------------------------------
drop policy if exists "calendar_events: quem pode ver lê" on public.calendar_events;
create policy "calendar_events: quem pode ver lê"
  on public.calendar_events for select to authenticated
  using (
    public.can_see_everything()
    or public.is_office()
    or requester_id = (select auth.uid())
    or (status = 'approved' and (visibility = 'all' or visible_to && public.my_departments()))
  );

drop policy if exists "calendar_events: admin ou quem criou altera" on public.calendar_events;
create policy "calendar_events: administrativo ou quem criou altera"
  on public.calendar_events for update to authenticated
  using (public.is_office() or (requester_id = (select auth.uid()) and public.has_role('leader')))
  with check (
    public.is_office()
    or (requester_id = (select auth.uid()) and public.has_role('leader') and status = 'approved')
  );

drop policy if exists "calendar_events: admin ou quem criou exclui" on public.calendar_events;
create policy "calendar_events: administrativo ou quem criou exclui"
  on public.calendar_events for delete to authenticated
  using (public.is_office() or (requester_id = (select auth.uid()) and public.has_role('leader')));

-- Cultos fixos ------------------------------------------------------------------
drop policy if exists "service_schedules: admin gerencia" on public.service_schedules;
create policy "service_schedules: administrativo gerencia"
  on public.service_schedules for all to authenticated
  using (public.is_office()) with check (public.is_office());

-- Banner padrão dos cultos: o administrativo envia/apaga só na pasta cultos/
drop policy if exists "posters: administrativo envia banner" on storage.objects;
create policy "posters: administrativo envia banner"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'posters' and (storage.foldername(name))[1] = 'cultos' and public.is_office());
drop policy if exists "posters: administrativo lê banner" on storage.objects;
create policy "posters: administrativo lê banner"
  on storage.objects for select to authenticated
  using (bucket_id = 'posters' and (storage.foldername(name))[1] = 'cultos' and public.is_office());
drop policy if exists "posters: administrativo apaga banner" on storage.objects;
create policy "posters: administrativo apaga banner"
  on storage.objects for delete to authenticated
  using (bucket_id = 'posters' and (storage.foldername(name))[1] = 'cultos' and public.is_office());
