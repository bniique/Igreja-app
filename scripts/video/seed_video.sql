\set ON_ERROR_STOP 1
begin;
create or replace function pg_temp.as_user(_email text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', (select id from auth.users where email=_email), 'role','authenticated')::text, false);
  perform set_config('request.jwt.claim.sub', (select id::text from auth.users where email=_email), false);
end $$;
\i ../../supabase/exemplo_video.sql
update service_schedules set setlist_departments = '{umadeb,creio,ufadeb,unadikids}' where name in ('Culto da Família','Santa Ceia');

select pg_temp.as_user('midia@teste.local');
insert into announcements(title, description, event_date, event_time, is_festivity, show_on_mural, show_on_pulpit) values
 ('Batismo nas águas', 'Inscrições abertas na secretaria até o fim do mês. Fale com a secretaria pelo app.', null, null, false, true, true),
 ('Campanha do agasalho', 'Traga roupas e cobertores em bom estado. Entregar na secretaria.', null, null, false, true, true);
insert into songs(title, artist, lyrics_slides) values
 ('Gratidão (letra de exemplo)', 'UMADEB', '[{"text":"Te louvamos, ó Senhor,\ncom alegria e gratidão"},{"text":"Tua graça nos sustenta,\nTeu amor nos guia"},{"text":"Toda honra e toda glória\npertencem a Ti, Senhor"}]'),
 ('Fiel (letra de exemplo)', 'CREIO', '[{"text":"Fiel é o Senhor\nem tudo o que promete"},{"text":"Em cada manhã\nTua bondade se renova"}]'),
 ('Alegria (letra de exemplo)', 'UNADIKIDS', '[{"text":"Bate palmas, vem louvar\no Senhor que nos criou"},{"text":"Com alegria vamos cantar\nJesus nos amou"}]');
insert into projection_backgrounds(title, category, image_url, overlay_opacity, is_default)
select 'Azul da igreja', c, 'http://localhost:54321/storage/v1/object/public/backgrounds/video/fundo.jpg', 0.25, true
  from unnest(enum_range(null::background_category)) c;

select pg_temp.as_user('lider2@teste.local');
insert into service_setlist(service_date, department, song_id, accompaniment_type, order_index, service_schedule_id)
select church_today() + ((7 - extract(dow from church_today())::int) % 7), 'creio', (select id from songs where title like 'Fiel%'), 'orchestra', 1,
       (select id from service_schedules where name='Culto da Família');
insert into media_requests(kind, department, event_name, event_date, event_time, theme, verse, confirmed_names, formats, publish_on_mural)
values ('festividade','creio','Aniversário do CREIO', church_today()+60, '19:00', 'Orai sem cessar', '1Ts 5:17', 'Pr. Daniel Souza', '{feed_4_5,stories_9_16}', true);

-- Louvores de hoje (para o telão)
select pg_temp.as_user('midia@teste.local');
insert into service_setlist(service_date, department, song_id, accompaniment_type, order_index)
values (church_today(), 'umadeb', (select id from songs where title like 'Gratidão%'), 'orchestra', 1),
       (church_today(), 'unadikids', (select id from songs where title like 'Alegria%'), 'orchestra', 2);

select pg_temp.as_user('lider@teste.local');
insert into media_requests(kind, department, event_name, event_date, event_time, theme, verse, confirmed_names, formats, location, publish_on_mural)
values ('festividade','umadeb','51º Aniversário UMADEB', church_today()+16, '18:30', 'Rendição', 'Jo 3:30', 'Preletor a confirmar', '{feed_4_5,stories_9_16,telao_16_9}', 'Templo sede', true);

select pg_temp.as_user('membro@teste.local');
insert into secretary_messages(full_name, phone, topic, message) values ('Maria Souza', '11988887777', 'Batismo', 'Quero me batizar no próximo batismo. Como faço?');

select pg_temp.as_user('recepcao@teste.local');
insert into visitors(names, has_congregation, congregation_name, is_invited, invited_by, city)
values ('João Pereira', false, null, true, 'Irmão Lucas', null);
insert into visitors(service_date, names, has_congregation, congregation_name, is_invited) values (church_today()-3, 'Marcos Lima', true, 'AD Brás', false);

select pg_temp.as_user('midia@teste.local');
insert into media_availability(weekday, start_time, end_time, booking_types) select w, '09:00', '17:00', '{photo,video,meeting}' from generate_series(1,6) w;
commit;
set session_replication_role = replica;
update media_requests set status='in_progress' where event_name='51º Aniversário UMADEB';
update secretary_messages set status='answered', reply='Paz do Senhor, Maria! As inscrições são aqui na secretaria até o dia 30. Traga um documento com foto.', replied_by=(select id from auth.users where email='office@teste.local'), replied_at=now() where full_name='Maria Souza';
set session_replication_role = origin;
