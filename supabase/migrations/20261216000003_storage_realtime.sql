-- =============================================================================
-- Fase 1 — Storage (buckets + políticas) e Realtime
-- =============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('posters',          'posters',          true,  10485760, array['image/jpeg', 'image/png', 'image/webp']),
  ('media-previews',   'media-previews',   false, 52428800, array['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'application/pdf']),
  ('backgrounds',      'backgrounds',      true,  31457280, array['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/webm'])
on conflict (id) do nothing;

-- posters: público para leitura (compartilhamento no WhatsApp); mídia envia
create policy "posters: mídia envia"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'posters' and public.has_role('media'));
create policy "posters: mídia gerencia"
  on storage.objects for update to authenticated
  using (bucket_id = 'posters' and public.has_role('media'));
create policy "posters: mídia exclui"
  on storage.objects for delete to authenticated
  using (bucket_id = 'posters' and public.has_role('media'));

-- media-previews: pasta = id do media_request; líder dono e mídia leem
create policy "media-previews: mídia envia"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'media-previews' and public.has_role('media'));
create policy "media-previews: mídia exclui"
  on storage.objects for delete to authenticated
  using (bucket_id = 'media-previews' and public.has_role('media'));
create policy "media-previews: dono do pedido e mídia leem"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'media-previews'
    and (
      public.has_role('media')
      or exists (
        select 1 from public.media_requests r
        where r.id::text = (storage.foldername(name))[1]
          and r.requester_id = (select auth.uid())
      )
    )
  );

-- backgrounds: leitura pública (tela de projeção/OBS); mídia gerencia
create policy "backgrounds: mídia envia"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'backgrounds' and public.has_role('media'));
create policy "backgrounds: mídia gerencia"
  on storage.objects for update to authenticated
  using (bucket_id = 'backgrounds' and public.has_role('media'));
create policy "backgrounds: mídia exclui"
  on storage.objects for delete to authenticated
  using (bucket_id = 'backgrounds' and public.has_role('media'));

-- -----------------------------------------------------------------------------
-- Realtime: tabelas que alimentam o púlpito, a projeção e o Kanban
-- -----------------------------------------------------------------------------
alter publication supabase_realtime add table public.visitors;
alter publication supabase_realtime add table public.service_setlist;
alter publication supabase_realtime add table public.media_requests;

-- Canais privados de broadcast da projeção (fallback do BroadcastChannel):
-- tópico "projection:<culto>" — somente projeção/mídia enviam, autenticados escutam.
create policy "realtime: autenticados escutam a projeção"
  on realtime.messages for select to authenticated
  using (realtime.topic() like 'projection:%');

create policy "realtime: operador de projeção transmite"
  on realtime.messages for insert to authenticated
  with check (realtime.topic() like 'projection:%' and public.has_role('projection'));
