-- Cole no SQL Editor do Supabase e execute uma vez (Agenda sem aprovação).
-- =============================================================================
-- Agenda sem aprovação: o líder marca direto; altera/exclui só o que ele criou.
-- O admin só é alertado quando há choque de data/turno (feito no app).
-- =============================================================================

alter table public.calendar_events alter column status set default 'approved';
update public.calendar_events set status = 'approved' where status = 'requested';

drop policy if exists "calendar_events: líderes solicitam" on public.calendar_events;
drop policy if exists "calendar_events: líderes marcam" on public.calendar_events;
create policy "calendar_events: líderes marcam"
  on public.calendar_events for insert to authenticated
  with check (
    public.has_role('leader')
    and requester_id = (select auth.uid())
    and status = 'approved'
  );

drop policy if exists "calendar_events: admin gerencia" on public.calendar_events;
drop policy if exists "calendar_events: admin ou quem criou altera" on public.calendar_events;
create policy "calendar_events: admin ou quem criou altera"
  on public.calendar_events for update to authenticated
  using (public.has_role('admin') or (requester_id = (select auth.uid()) and public.has_role('leader')))
  with check (
    public.has_role('admin')
    or (requester_id = (select auth.uid()) and public.has_role('leader') and status = 'approved')
  );

drop policy if exists "calendar_events: admin exclui" on public.calendar_events;
drop policy if exists "calendar_events: admin ou quem criou exclui" on public.calendar_events;
create policy "calendar_events: admin ou quem criou exclui"
  on public.calendar_events for delete to authenticated
  using (public.has_role('admin') or (requester_id = (select auth.uid()) and public.has_role('leader')));
