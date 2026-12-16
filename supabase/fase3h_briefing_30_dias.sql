-- Cole no SQL Editor do Supabase e execute uma vez (Briefing: 30 dias).
-- =============================================================================
-- Briefing: pedir com 30 dias de antecedência. Com menos, o pedido entra
-- automaticamente como URGENTE (a mídia não recusa; o motivo é opcional).
-- =============================================================================

alter table public.media_requests drop constraint if exists media_requests_urgency_reason;

create or replace function public.enforce_media_request_lead_time()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.event_date < public.church_today() then
    raise exception 'A data do evento já passou.' using errcode = '23514';
  end if;
  -- urgência é calculada pelo banco, não escolhida por quem pede
  new.is_urgent := new.event_date < public.church_today() + 30;
  if not new.is_urgent then
    new.urgency_reason := null;
  end if;
  new.urgency_accepted := null;
  return new;
end;
$$;
