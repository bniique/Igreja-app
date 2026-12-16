-- Cole no SQL Editor do Supabase e execute uma vez (Solicitações administrativas).
-- =============================================================================
-- Solicitações administrativas: pastor acompanha (só leitura); líder cancela
-- enquanto pendente; limites de tamanho.
-- =============================================================================

drop policy if exists "admin_requests: pastor lê" on public.admin_requests;
create policy "admin_requests: pastor lê"
  on public.admin_requests for select to authenticated
  using (public.can_see_everything());

drop policy if exists "admin_request_notes: pastor lê" on public.admin_request_notes;
create policy "admin_request_notes: pastor lê"
  on public.admin_request_notes for select to authenticated
  using (public.can_see_everything());

drop policy if exists "admin_requests: dono cancela pendente" on public.admin_requests;
create policy "admin_requests: dono cancela pendente"
  on public.admin_requests for delete to authenticated
  using (requester_id = (select auth.uid()) and status = 'pending');

alter table public.admin_requests
  drop constraint if exists admin_requests_lengths,
  add constraint admin_requests_lengths check (
    length(department) <= 60 and length(category) <= 60 and length(title) <= 120
    and length(details) <= 2000 and (admin_notes is null or length(admin_notes) <= 1000)
  );

alter table public.admin_request_notes
  drop constraint if exists admin_request_notes_length,
  add constraint admin_request_notes_length check (note is null or length(note) <= 1000);
