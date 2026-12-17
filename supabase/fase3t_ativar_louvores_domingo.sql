-- Ativa o lembrete de louvores para os cultos em que todos os departamentos louvam.
-- O aviso sai na véspera (sábado à tarde para o Culto da Família; na véspera da Santa Ceia).
update public.service_schedules
   set setlist_departments = '{umadeb,creio,ufadeb,unadikids}'
 where lower(trim(name)) in ('culto da família', 'santa ceia');

-- Confira: devem aparecer os 2 cultos com os 4 departamentos.
select name, weekday, week_of_month, start_time, setlist_departments
  from public.service_schedules
 where cardinality(setlist_departments) > 0;
