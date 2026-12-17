-- =============================================================================
-- Lembretes automáticos (uma vez por dia, pela tarefa agendada da Vercel).
-- - Líder: amanhã tem culto/festividade do departamento e ainda não mandou os louvores.
-- - Todos: amanhã tem festividade.
-- - Mídia: pedidos parados (em "briefing" há mais de 2 dias, ou evento em até 7 dias
--   e ainda sem prévia).
-- Só o servidor do app (com o token de envio) chama. Cada lembrete sai uma vez só
-- (push_reminder_log), mesmo que a tarefa rode de novo.
-- =============================================================================

create table if not exists public.push_reminder_log (
  key      text primary key check (length(key) <= 200),
  sent_at  timestamptz not null default now()
);
-- RLS ligado e nenhuma policy: só a função abaixo acessa.
alter table public.push_reminder_log enable row level security;
revoke all on public.push_reminder_log from anon, authenticated;

create or replace function public.push_daily_reminders(_token text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  _today    date := public.church_today();
  _tomorrow date := public.church_today() + 1;
  _items    jsonb := '[]'::jsonb;
  r         record;
  _targets  jsonb;
begin
  if not public.push_token_ok(_token) then
    raise exception 'Token de envio inválido.' using errcode = '42501';
  end if;

  -- Limpa o histórico antigo
  delete from public.push_reminder_log where sent_at < now() - interval '60 days';

  -- 1) Louvores que faltam para amanhã (por departamento)
  for r in
    with expected as (
      select s.department as dept, s.name as label, s.start_time as at
        from public.service_schedules s
       where s.active
         and s.department is not null
         and s.weekday = extract(dow from _tomorrow)
         and (s.week_of_month is null or s.week_of_month = ceil(extract(day from _tomorrow) / 7.0))
         and not exists (
           select 1 from public.service_banner_changes c
            where c.schedule_id = s.id and c.only_that_day and c.cancelled and c.starts_on = _tomorrow)
      union all
      select a.department, a.title, a.event_time
        from public.announcements a
       where a.is_festivity and a.event_date = _tomorrow and a.department is not null
    )
    select lower(e.dept) as dept,
           string_agg(e.label, ' e ' order by e.at nulls last) as label,
           min(e.at) as at
      from expected e
     where not exists (
       select 1 from public.service_setlist l
        where l.service_date = _tomorrow and lower(l.department) = lower(e.dept))
     group by lower(e.dept)
  loop
    if exists (select 1 from public.push_reminder_log where key = 'louvores:' || _tomorrow || ':' || r.dept) then
      continue;
    end if;
    insert into public.push_reminder_log (key) values ('louvores:' || _tomorrow || ':' || r.dept);
    select coalesce(jsonb_agg(jsonb_build_object('endpoint', s.endpoint, 'p256dh', s.p256dh, 'auth', s.auth)), '[]')
      into _targets
      from public.push_subscriptions s
      join public.profiles p on p.id = s.user_id
     where p.roles::text[] && '{leader}'
       and (r.dept = any (select lower(x) from unnest(p.departments) x) or lower(p.department) = r.dept);
    _items := _items || jsonb_build_object(
      'kind', 'louvores', 'department', r.dept, 'label', r.label, 'time', r.at, 'targets', _targets);
  end loop;

  -- 2) Festividade amanhã: todo mundo
  for r in
    select a.id, a.title, a.department, a.event_time
      from public.announcements a
     where a.is_festivity and a.event_date = _tomorrow and a.show_on_mural
     order by a.event_time nulls last
  loop
    if exists (select 1 from public.push_reminder_log where key = 'festa:' || r.id) then
      continue;
    end if;
    insert into public.push_reminder_log (key) values ('festa:' || r.id);
    select coalesce(jsonb_agg(jsonb_build_object('endpoint', s.endpoint, 'p256dh', s.p256dh, 'auth', s.auth)), '[]')
      into _targets
      from public.push_subscriptions s;
    _items := _items || jsonb_build_object(
      'kind', 'festa', 'id', r.id, 'label', r.title, 'department', r.department, 'time', r.event_time, 'targets', _targets);
  end loop;

  -- 3) Mídia: pedidos parados (um resumo por dia)
  select count(*)::int as total,
         count(*) filter (where m.is_urgent)::int as urgent,
         (array_agg(m.event_name order by m.event_date, m.event_time))[1] as next_name,
         min(m.event_date) as next_date
    into r
    from public.media_requests m
   where m.status in ('briefing', 'in_progress')
     and m.event_date >= _today
     and ((m.status = 'briefing' and m.created_at < now() - interval '2 days')
          or m.event_date <= _today + 7);
  if r.total > 0 and not exists (select 1 from public.push_reminder_log where key = 'midia:' || _today) then
    insert into public.push_reminder_log (key) values ('midia:' || _today);
    select coalesce(jsonb_agg(jsonb_build_object('endpoint', s.endpoint, 'p256dh', s.p256dh, 'auth', s.auth)), '[]')
      into _targets
      from public.push_subscriptions s
      join public.profiles p on p.id = s.user_id
     where p.roles::text[] && '{media}';
    _items := _items || jsonb_build_object(
      'kind', 'midia', 'count', r.total, 'urgent', r.urgent, 'label', r.next_name, 'date', r.next_date, 'targets', _targets);
  end if;

  return jsonb_build_object(
    'public_key', (select c.public_key from public.push_config c where c.id = 1),
    'items', _items);
end;
$$;
-- A tarefa agendada roda sem login (anon): o token de envio é a proteção.
revoke execute on function public.push_daily_reminders(text) from public;
grant execute on function public.push_daily_reminders(text) to anon, authenticated;
grant execute on function public.push_forget(text, text) to anon;


-- =============================================================================
-- Lembrete de louvores para cultos sem departamento próprio (ex.: Culto da Família
-- de domingo, em que cada departamento canta um louvor).
-- service_schedules.setlist_departments = departamentos que devem enviar louvores
-- para aquele culto. Começa vazio (desligado): para ativar, preencher a lista.
-- =============================================================================

alter table public.service_schedules
  add column if not exists setlist_departments text[] not null default '{}';
alter table public.service_schedules
  drop constraint if exists service_schedules_setlist_departments_check,
  add constraint service_schedules_setlist_departments_check check (
    cardinality(setlist_departments) <= 20
    and array_to_string(setlist_departments, ',') ~ '^([a-z0-9-]{2,40}(,[a-z0-9-]{2,40})*)?$'
  );

create or replace function public.push_daily_reminders(_token text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  _today    date := public.church_today();
  _tomorrow date := public.church_today() + 1;
  _items    jsonb := '[]'::jsonb;
  r         record;
  _targets  jsonb;
begin
  if not public.push_token_ok(_token) then
    raise exception 'Token de envio inválido.' using errcode = '42501';
  end if;

  -- Limpa o histórico antigo
  delete from public.push_reminder_log where sent_at < now() - interval '60 days';

  -- 1) Louvores que faltam para amanhã (por departamento)
  for r in
    with expected as (
      select d.dept, s.name as label, s.start_time as at
        from public.service_schedules s
       cross join lateral (
         select distinct x as dept from unnest(array[s.department] || s.setlist_departments) x where x is not null
       ) d
       where s.active
         and s.weekday = extract(dow from _tomorrow)
         and (s.week_of_month is null or s.week_of_month = ceil(extract(day from _tomorrow) / 7.0))
         and not exists (
           select 1 from public.service_banner_changes c
            where c.schedule_id = s.id and c.only_that_day and c.cancelled and c.starts_on = _tomorrow)
      union all
      select a.department, a.title, a.event_time
        from public.announcements a
       where a.is_festivity and a.event_date = _tomorrow and a.department is not null
    )
    select lower(e.dept) as dept,
           string_agg(e.label, ' e ' order by e.at nulls last) as label,
           min(e.at) as at
      from expected e
     where not exists (
       select 1 from public.service_setlist l
        where l.service_date = _tomorrow and lower(l.department) = lower(e.dept))
     group by lower(e.dept)
  loop
    if exists (select 1 from public.push_reminder_log where key = 'louvores:' || _tomorrow || ':' || r.dept) then
      continue;
    end if;
    insert into public.push_reminder_log (key) values ('louvores:' || _tomorrow || ':' || r.dept);
    select coalesce(jsonb_agg(jsonb_build_object('endpoint', s.endpoint, 'p256dh', s.p256dh, 'auth', s.auth)), '[]')
      into _targets
      from public.push_subscriptions s
      join public.profiles p on p.id = s.user_id
     where p.roles::text[] && '{leader}'
       and (r.dept = any (select lower(x) from unnest(p.departments) x) or lower(p.department) = r.dept);
    _items := _items || jsonb_build_object(
      'kind', 'louvores', 'department', r.dept, 'label', r.label, 'time', r.at, 'targets', _targets);
  end loop;

  -- 2) Festividade amanhã: todo mundo
  for r in
    select a.id, a.title, a.department, a.event_time
      from public.announcements a
     where a.is_festivity and a.event_date = _tomorrow and a.show_on_mural
     order by a.event_time nulls last
  loop
    if exists (select 1 from public.push_reminder_log where key = 'festa:' || r.id) then
      continue;
    end if;
    insert into public.push_reminder_log (key) values ('festa:' || r.id);
    select coalesce(jsonb_agg(jsonb_build_object('endpoint', s.endpoint, 'p256dh', s.p256dh, 'auth', s.auth)), '[]')
      into _targets
      from public.push_subscriptions s;
    _items := _items || jsonb_build_object(
      'kind', 'festa', 'id', r.id, 'label', r.title, 'department', r.department, 'time', r.event_time, 'targets', _targets);
  end loop;

  -- 3) Mídia: pedidos parados (um resumo por dia)
  select count(*)::int as total,
         count(*) filter (where m.is_urgent)::int as urgent,
         (array_agg(m.event_name order by m.event_date, m.event_time))[1] as next_name,
         min(m.event_date) as next_date
    into r
    from public.media_requests m
   where m.status in ('briefing', 'in_progress')
     and m.event_date >= _today
     and ((m.status = 'briefing' and m.created_at < now() - interval '2 days')
          or m.event_date <= _today + 7);
  if r.total > 0 and not exists (select 1 from public.push_reminder_log where key = 'midia:' || _today) then
    insert into public.push_reminder_log (key) values ('midia:' || _today);
    select coalesce(jsonb_agg(jsonb_build_object('endpoint', s.endpoint, 'p256dh', s.p256dh, 'auth', s.auth)), '[]')
      into _targets
      from public.push_subscriptions s
      join public.profiles p on p.id = s.user_id
     where p.roles::text[] && '{media}';
    _items := _items || jsonb_build_object(
      'kind', 'midia', 'count', r.total, 'urgent', r.urgent, 'label', r.next_name, 'date', r.next_date, 'targets', _targets);
  end if;

  return jsonb_build_object(
    'public_key', (select c.public_key from public.push_config c where c.id = 1),
    'items', _items);
end;
$$;
