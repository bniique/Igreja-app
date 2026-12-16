-- Cole no SQL Editor do Supabase e execute uma vez (Mural e Galeria).
-- =============================================================================
-- Mural & Galeria pós-culto
-- =============================================================================

-- Link dos reels/vídeos (Instagram etc.) na galeria, além do álbum (gallery_url).
alter table public.announcements
  add column if not exists reels_url text;

-- Links sempre https; festividade sempre tem data.
alter table public.announcements
  drop constraint if exists announcements_links_https,
  add constraint announcements_links_https check (
        (poster_url  is null or poster_url  ~* '^https://')
    and (gallery_url is null or gallery_url ~* '^https://')
    and (reels_url   is null or reels_url   ~* '^https://')
  ),
  drop constraint if exists announcements_festivity_date,
  add constraint announcements_festivity_date check (not is_festivity or event_date is not null);

create index if not exists announcements_created_idx on public.announcements (created_at desc);

-- A mídia precisa "ler" os objetos do bucket para conseguir apagá-los/substituí-los
-- (o download público dos cartazes continua funcionando pela URL pública).
drop policy if exists "posters: mídia lê" on storage.objects;
create policy "posters: mídia lê"
  on storage.objects for select to authenticated
  using (bucket_id = 'posters' and public.has_role('media'));
