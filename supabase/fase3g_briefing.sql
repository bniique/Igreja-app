-- Cole no SQL Editor do Supabase e execute uma vez (Briefing da mídia).
-- =============================================================================
-- Briefing da mídia: pastor acompanha; link final sempre https; prévia na pasta do pedido
-- =============================================================================

drop policy if exists "media_requests: pastor lê" on public.media_requests;
create policy "media_requests: pastor lê"
  on public.media_requests for select to authenticated
  using (public.can_see_everything());

drop policy if exists "media-previews: pastor lê" on storage.objects;
create policy "media-previews: pastor lê"
  on storage.objects for select to authenticated
  using (bucket_id = 'media-previews' and public.can_see_everything());

alter table public.media_requests
  drop constraint if exists media_requests_links,
  add constraint media_requests_links check (
    (final_url is null or final_url ~* '^https://')
    and (preview_url is null or preview_url like id::text || '/%')
  ),
  drop constraint if exists media_requests_lengths,
  add constraint media_requests_lengths check (
    length(department) <= 60 and length(event_name) <= 120 and length(theme) <= 200
    and length(verse) <= 200 and length(confirmed_names) <= 500
    and (notes is null or length(notes) <= 1000)
    and (urgency_reason is null or length(urgency_reason) <= 500)
    and (leader_feedback is null or length(leader_feedback) <= 1000)
  );
