-- =============================================================================
-- DADOS DE EXEMPLO PARA O VÍDEO (4 festividades com os cartazes reais da igreja).
-- As datas ficam nos próximos sábados, contados a partir do dia em que rodar.
-- Não dispara notificação. Para apagar antes do lançamento: supabase/exemplo_video_apagar.sql
-- =============================================================================
with sab as (
  select public.church_today() + ((6 - extract(dow from public.church_today())::int + 7) % 7) as d
)
insert into public.announcements
  (id, title, description, event_date, event_time, is_festivity, department, theme, preacher, singers,
   poster_url, show_on_mural, show_on_pulpit)
select v.id::uuid, v.title, v.descr, sab.d + v.plus, v.at::time, true, v.dep, v.theme, v.preacher, v.singers,
       'https://igreja-app-seven-pi.vercel.app/exemplos/' || v.img, true, true
  from sab, (values
    ('e0000000-0000-4000-8000-000000000001', '54º Aniversário UNADIKIDS',
     'Sábado às 15h e domingo às 18h. "E viu Deus tudo quanto tinha feito, e eis que era muito bom" (Gênesis 1:31). Traga as crianças!',
     7, '15:00', 'unadikids', 'Deus, o Criador do Mundo', null, 'Turma do Tio Edy e Tia Adna', 'unadikids.jpg'),
    ('e0000000-0000-4000-8000-000000000002', '51º Aniversário UMADEB',
     'Sábado às 9h e 18h30, domingo às 18h. "É necessário que ele cresça e que eu diminua" (João 3:30).',
     14, '18:30', 'umadeb', 'Rendição', null, null, 'umadeb.jpg'),
    ('e0000000-0000-4000-8000-000000000003', '52º Aniversário UFADEB',
     'Sábado às 8h e 18h30, domingo às 18h. 1 Crônicas 28:20.',
     28, '18:30', 'ufadeb', 'O Deus que Fortalece', null, null, 'ufadeb.jpg'),
    ('e0000000-0000-4000-8000-000000000004', '47º Aniversário Coral Ebenézer',
     'Sábado às 18h30 e domingo às 17h30. "Mas Deus prova o seu amor para conosco em que Cristo morreu por nós, sendo nós ainda pecadores" (Romanos 5:8).',
     42, '18:30', 'coral-ebenezer', 'A Cruz é Prova do Amor de Deus por Nós', null, null, 'coral-ebenezer.jpg')
  ) as v(id, title, descr, plus, at, dep, theme, preacher, singers, img)
on conflict (id) do update
  set event_date = excluded.event_date, title = excluded.title, description = excluded.description,
      event_time = excluded.event_time, poster_url = excluded.poster_url;

-- Confira: devem aparecer as 4 festividades com as datas.
select title, event_date, event_time from public.announcements
 where id::text like 'e0000000-0000-4000-8000-00000000000%' order by event_date;
