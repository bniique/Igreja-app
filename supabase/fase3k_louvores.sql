-- Cole no SQL Editor do Supabase e execute uma vez (Envio de Louvores).
-- =============================================================================
-- Envio de louvores: item ligado ao culto do dia (EBD, Família…), observação
-- (tom, momento), líder só envia para hoje em diante, autor da letra pode
-- corrigi-la, limites de tamanho.
-- =============================================================================

alter table public.service_setlist
  add column if not exists service_schedule_id uuid references public.service_schedules (id) on delete set null,
  add column if not exists notes text;

alter table public.service_setlist
  drop constraint if exists service_setlist_lengths,
  add constraint service_setlist_lengths check (
    length(department) <= 60
    and (custom_title is null or length(custom_title) <= 150)
    and (notes is null or length(notes) <= 300)
    and (playback_url is null or length(playback_url) <= 500)
  );

drop policy if exists "service_setlist: líderes e mídia enviam" on public.service_setlist;
create policy "service_setlist: líderes e mídia enviam"
  on public.service_setlist for insert to authenticated
  with check (
    public.has_any_role('{leader,media}')
    and created_by = (select auth.uid())
    and (service_date >= public.church_today() or public.has_role('media'))
  );

alter table public.songs
  drop constraint if exists songs_lengths,
  add constraint songs_lengths check (
    length(title) <= 150
    and (artist is null or length(artist) <= 120)
    and jsonb_array_length(lyrics_slides) <= 80
  );

drop policy if exists "songs: autor edita" on public.songs;
create policy "songs: autor edita"
  on public.songs for update to authenticated
  using (created_by = (select auth.uid()) and public.has_role('leader'))
  with check (created_by = (select auth.uid()) and public.has_role('leader'));
