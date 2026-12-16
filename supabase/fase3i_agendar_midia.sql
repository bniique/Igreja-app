-- Cole no SQL Editor do Supabase e execute uma vez (Agendar com a Mídia).
-- =============================================================================
-- Agendar com a Mídia: horário precisa estar dentro de uma janela livre da mídia;
-- o líder só cancela (não muda o horário); pastor acompanha.
-- =============================================================================

create or replace function public.enforce_media_booking_window()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  _start timestamp := new.starts_at at time zone 'America/Sao_Paulo';
  _end   timestamp := new.ends_at   at time zone 'America/Sao_Paulo';
begin
  if tg_op = 'UPDATE' then
    if (new.starts_at, new.ends_at, new.booking_type, new.requester_id)
       is distinct from (old.starts_at, old.ends_at, old.booking_type, old.requester_id)
       and not public.has_role('media') then
      raise exception 'Para mudar o horário, cancele e agende de novo.' using errcode = '42501';
    end if;
    if new.status = 'cancelled' or (new.starts_at = old.starts_at and new.ends_at = old.ends_at) then
      return new;
    end if;
  end if;

  if new.status <> 'confirmed' then
    return new;
  end if;

  if _start::date <> _end::date or not exists (
    select 1 from public.media_availability a
     where a.is_active
       and a.weekday = extract(dow from _start)
       and a.start_time <= _start::time
       and a.end_time   >= _end::time
       and new.booking_type = any (a.booking_types)
  ) then
    raise exception 'Esse horário não está disponível na agenda da mídia.' using errcode = '23514';
  end if;
  return new;
end;
$$;

drop trigger if exists media_bookings_window on public.media_bookings;
create trigger media_bookings_window
  before insert or update on public.media_bookings
  for each row execute function public.enforce_media_booking_window();

alter table public.media_bookings
  drop constraint if exists media_bookings_lengths,
  add constraint media_bookings_lengths check (length(department) <= 60 and length(purpose) <= 300);

drop policy if exists "media_bookings: pastor lê" on public.media_bookings;
create policy "media_bookings: pastor lê"
  on public.media_bookings for select to authenticated
  using (public.can_see_everything());
