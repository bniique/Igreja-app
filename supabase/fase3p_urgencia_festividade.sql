-- =============================================================================
-- Antecedência de 30 dias só vale para FESTIVIDADE. Evento não vira urgência.
-- =============================================================================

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
  new.is_urgent := new.kind = 'festividade' and new.event_date < public.church_today() + 30;
  if not new.is_urgent then
    new.urgency_reason := null;
  end if;
  new.urgency_accepted := null;
  return new;
end;
$$;

-- pedidos de evento já enviados deixam de ser urgentes
update public.media_requests set is_urgent = false where kind = 'evento' and is_urgent;
