const U = { office:'00000000-0000-0000-0000-000000000012', pastor:'00000000-0000-0000-0000-000000000011', media2:'00000000-0000-0000-0000-000000000010', admin:'00000000-0000-0000-0000-00000000000a', leader:'00000000-0000-0000-0000-00000000000b', member:'00000000-0000-0000-0000-00000000000c', recep:'00000000-0000-0000-0000-00000000000d', media:'00000000-0000-0000-0000-00000000000e', leader2:'00000000-0000-0000-0000-00000000000f' }
let pass=0, fail=0
export default async function runRlsTests(db) {
  for (const [k,id] of Object.entries(U)) await db.query(`insert into auth.users values ($1, $2)`, [id, {full_name:k}])
  await db.exec(`update profiles set roles='{admin}' where id='${U.admin}';
   update profiles set roles='{leader}', department='Jovens' where id='${U.leader}';
   update profiles set roles='{leader}', department='Senhoras' where id='${U.leader2}';
   update profiles set roles='{reception}' where id='${U.recep}';
   update profiles set roles='{media}' where id='${U.media}';
   update profiles set roles='{media}' where id='${U.media2}';
   insert into harpa_hymns(number,title_pt,verses_pt) values (1,'Chuvas de Graça','["a"]');`)
  const as = async (who, sql, params=[]) => {
    await db.exec(`reset role; select set_config('request.jwt.claim.sub','${U[who]}',false); set role authenticated;`)
    try { return await db.query(sql, params) } finally { await db.exec('reset role') }
  }
  const ok = async (name, who, sql, p) => { try { const r = await as(who, sql, p); pass++; return r } catch(e){ fail++; console.log('✗ esperado OK:', name, '-', e.message) } }
  const ko = async (name, who, sql, p) => { try { const r = await as(who, sql, p); if (/^(update|delete)/i.test(sql.trim()) && r.affectedRows===0) { pass++; return } fail++; console.log('✗ esperado BLOQUEIO:', name) } catch { pass++ } }
  const d = (n) => `(public.church_today() + ${n})`

  await ok('perfil cria via trigger', 'member', `select * from profiles where id=auth.uid() and roles='{member}'`)
  await ko('membro não se promove', 'member', `update profiles set roles='{admin}' where id=auth.uid()`)
  await ok('membro muda o nome', 'member', `update profiles set full_name='Fulano' where id=auth.uid()`)
  await ok('admin promove', 'admin', `update profiles set roles='{member,reception}' where id='${U.member}'`)
  await db.exec(`update profiles set roles='{member}' where id='${U.member}'`)

  const mr = (n, urgent=false, reason=null) => `insert into media_requests(department,event_name,event_date,event_time,theme,verse,confirmed_names,formats,is_urgent,urgency_reason) values ('Jovens','Culto',${d(n)},'19:30','Tema','Jo 3:16','Pr. X','{feed_4_5}',${urgent},${reason?`'${reason}'`:'null'}) returning id`
  const r1 = await ok('líder pede com 40 dias', 'leader', mr(40))
  const ru = await ok('líder pede com 6 dias (vira urgente sozinho)', 'leader', mr(6))
  const urg = await as('leader', `select is_urgent from media_requests where id in ('${r1.rows[0].id}','${ru.rows[0].id}') order by event_date`)
  if (urg.rows[0].is_urgent === true && urg.rows[1].is_urgent === false) pass++; else { fail++; console.log('✗ urgência automática', urg.rows) }
  await ko('não pede para data passada', 'leader', mr(-1))
  await ko('membro não pede briefing', 'member', mr(6))
  const r2 = await as('leader2', `select count(*)::int c from media_requests`); if (r2.rows[0].c===0) pass++; else { fail++; console.log('✗ líder2 vê pedidos alheios') }
  const r3 = await as('media', `select count(*)::int c from media_requests`); if (r3.rows[0].c===2) pass++; else { fail++; console.log('✗ mídia não vê todos', r3.rows) }
  const id = r1.rows[0].id
  await ko('líder não move kanban', 'leader', `update media_requests set status='delivered' where id='${id}'`)
  await ok('mídia move kanban', 'media', `update media_requests set status='approval', preview_url='${id}/previa.jpg' where id='${id}'`)
  await ko('prévia fora da pasta do pedido', 'media', `update media_requests set preview_url='outro/x.jpg' where id='${id}'`)
  await ko('líder2 não aprova pedido alheio', 'leader2', `select review_media_preview('${id}', true)`)
  await ok('líder aprova prévia', 'leader', `select review_media_preview('${id}', true, 'Ficou ótimo')`)

  const bk = (h1,h2) => `insert into media_bookings(booking_type,starts_at,ends_at,department,purpose) values ('photo', date_trunc('day',now())+interval '3 day'+interval '${h1} hour', date_trunc('day',now())+interval '3 day'+interval '${h2} hour','Jovens','Fotos')`
  await ko('sem janela da mídia não agenda', 'leader', bk(10,11))
  await ko('líder não cria janela', 'leader', `insert into media_availability(weekday,start_time,end_time) values (1,'08:00','12:00')`)
  for (let w = 0; w < 7; w++) await ok('mídia abre janela '+w, 'media', `insert into media_availability(weekday,start_time,end_time,booking_types) values (${w},'00:00','23:59','{photo,video}')`)
  await ko('tipo fora da janela', 'leader', bk(10,11).replace("'photo'","'meeting'"))
  await ok('agenda 10-11', 'leader', bk(10,11))
  await ko('conflito 10:30-11:30', 'leader2', bk('10.5','11.5'))
  await ok('agenda 11-12 (encosta)', 'leader2', bk(11,12))
  const bs = await as('leader2', `select count(*)::int c from media_busy_slots(now(), now()+interval '10 day')`); if (bs.rows[0].c===2) pass++; else { fail++; console.log('✗ busy slots', bs.rows) }
  await ko('líder não muda horário', 'leader', `update media_bookings set starts_at=starts_at+interval '3 hour', ends_at=ends_at+interval '3 hour' where requester_id=auth.uid() returning id`)
  await ok('líder cancela o seu', 'leader', `update media_bookings set status='cancelled' where requester_id=auth.uid() returning id`)
  await ok('horário volta a ficar livre', 'leader2', bk('10.5','11'))

  await ok('recepção cadastra família', 'recep', `insert into visitors(names,has_congregation,congregation_name,is_invited,invited_by) values ('Carlos, Ana e Pedro',true,'AD Brás',true,'Irmã Maria')`)
  await ok('recepção sem congregação', 'recep', `insert into visitors(names,has_congregation,is_invited) values ('João',false,false)`)
  await ko('congregação vazia', 'recep', `insert into visitors(names,has_congregation,is_invited) values ('X',true,false)`)
  await ko('membro não cadastra visitante', 'member', `insert into visitors(names,has_congregation,is_invited) values ('X',false,false)`)
  await ok('recepção cadastra mesma congregação (case)', 'recep', `insert into visitors(names,has_congregation,congregation_name,is_invited) values ('Y',true,'ad brás ',false)`)
  const cg = await as('member', `select count(*)::int c from congregations`); if (cg.rows[0].c===1) pass++; else { fail++; console.log('✗ congregations', cg.rows) }
  const vm = await as('member', `select count(*)::int c from visitors`); if (vm.rows[0].c===0) pass++; else { fail++; console.log('✗ membro vê visitantes') }
  await ok('líder marca apresentado', 'leader', `update visitors set presented=true where names='João'`)
  const pa = await db.query(`select presented_at from visitors where names='João'`); if (pa.rows[0].presented_at) pass++; else { fail++; console.log('✗ presented_at') }

  await ko('playback sem link', 'leader', `insert into service_setlist(service_date,department,harpa_number,accompaniment_type) values (current_date,'Jovens',1,'playback')`)
  await ko('playback link inválido', 'leader', `insert into service_setlist(service_date,department,harpa_number,accompaniment_type,playback_url) values (current_date,'Jovens',1,'playback','https://evil.com/x')`)
  await ok('playback youtube', 'leader', `insert into service_setlist(service_date,department,harpa_number,accompaniment_type,playback_url) values (current_date,'Jovens',1,'playback','https://www.youtube.com/watch?v=abc')`)
  await ok('orquestra', 'leader', `insert into service_setlist(service_date,department,custom_title,accompaniment_type) values (current_date,'Jovens','Novo louvor','orchestra')`)
  await ko('líder2 apaga item alheio', 'leader2', `delete from service_setlist where department='Jovens'`)

  await ok('líder cadastra letra', 'leader', `insert into songs(title,artist,lyrics_slides) values ('Grande é o Senhor','X','["a","b"]')`)
  await ko('líder não edita letra alheia', 'leader2', `update songs set title='y' returning id`)
  await ok('autor corrige a própria letra', 'leader', `update songs set lyrics_slides='[{"text":"a"},{"text":"b"}]' where title='Grande é o Senhor' returning id`)
  await ko('líder não envia louvor para data passada', 'leader', `insert into service_setlist(service_date,department,custom_title,accompaniment_type) values (current_date-3,'Jovens','X','orchestra')`)
  await ok('louvor ligado ao culto com observação', 'leader', `insert into service_setlist(service_date,department,custom_title,accompaniment_type,notes,service_schedule_id) values (current_date+2,'Jovens','Y','orchestra','Tom: G',(select id from service_schedules limit 1))`)
  await ko('membro não envia louvor', 'member', `insert into service_setlist(service_date,department,custom_title,accompaniment_type) values (current_date+2,'Jovens','Z','orchestra')`)
  await ok('mídia traduz harpa', 'media', `update harpa_hymns set verses_es='["b"]', title_es='Lluvias de Gracia' where number=1`)
  await ko('líder não traduz harpa', 'leader', `update harpa_hymns set title_es='z' where number=1`)

  await ok('cal 1', 'leader', `insert into calendar_events(title,department,event_date,shift) values ('Congresso','Jovens',${d(20)},'noite')`)
  await ok('cal 2', 'leader2', `insert into calendar_events(title,department,event_date,shift) values ('Chá','Senhoras',${d(20)},'noite')`)
  const cc = await as('admin', `select count(*)::int c from calendar_conflicts`); if (cc.rows[0].c===2) pass++; else { fail++; console.log('✗ conflitos', cc.rows) }
  await ko('líder não altera evento de outro', 'leader', `update calendar_events set title='x' where title='Chá' returning id`)
  await ko('líder não exclui evento de outro', 'leader', `delete from calendar_events where title='Chá' returning id`)
  await ok('líder altera o próprio evento', 'leader', `update calendar_events set description='ok' where title='Congresso' returning id`)
  await ko('líder não pode recusar/deixar pendente', 'leader', `update calendar_events set status='requested' where title='Congresso' returning id`)

  const ar = await ok('líder abre pedido admin', 'leader', `insert into admin_requests(department,category,title,details) values ('Jovens','Compra','Cadeiras','10 cadeiras') returning id`)
  await ok('admin aprova', 'admin', `update admin_requests set status='approved', admin_notes='Ok' where id='${ar.rows[0].id}'`)
  const hn = await as('leader', `select count(*)::int c from admin_request_notes`); if (hn.rows[0].c===1) pass++; else { fail++; console.log('✗ histórico', hn.rows) }
  await ok('líder comenta', 'leader', `insert into admin_request_notes(request_id,note) values ('${ar.rows[0].id}','Obrigado')`)
  await ko('líder2 comenta pedido alheio', 'leader2', `insert into admin_request_notes(request_id,note) values ('${ar.rows[0].id}','x')`)
  await ko('membro publica aviso', 'member', `insert into announcements(title) values ('x')`)
  await ok('mídia publica aviso', 'media', `insert into announcements(title,is_festivity,event_date) values ('Santa Ceia',true,current_date)`)

  // Filhos (opcional)
  await ok('recepção cadastra com filhos', 'recep', `insert into visitors(names,children,has_congregation,is_invited) values ('Marcos e Júlia','Pedro e Lucas',false,false)`)
  await ko('filhos vazio não', 'recep', `insert into visitors(names,children,has_congregation,is_invited) values ('X','   ',false,false)`)

  // Aba Membros e Acessos
  const lu = await ok('admin lista usuários', 'admin', `select * from admin_list_users()`)
  if (lu && lu.rows.length === 9) pass++; else { fail++; console.log('✗ admin_list_users', lu && lu.rows.length) }
  await ko('membro não lista usuários', 'member', `select * from admin_list_users()`)
  await ko('líder não lista usuários', 'leader', `select * from admin_list_users()`)
  await ko('último admin não pode se rebaixar', 'admin', `update profiles set roles='{member}' where id=auth.uid()`)
  await ok('admin promove outro admin', 'admin', `update profiles set roles='{member,admin}' where id='${U.media}'`)
  await ok('com 2 admins, um pode sair', 'admin', `update profiles set roles='{member}' where id='${U.media}'`)
  await ok('admin define departamento', 'admin', `update profiles set department='Louvor', roles='{member,leader}' where id='${U.member}'`)

  // Cargo
  await ok('admin define cargo', 'admin', `update profiles set church_title='Presbítero' where id='${U.leader}'`)
  await ko('líder não muda o próprio cargo', 'leader', `update profiles set church_title='Pastor' where id=auth.uid()`)
  const lc = await as('admin', `select church_title from admin_list_users() where id='${U.leader}'`)
  if (lc.rows[0]?.church_title === 'Presbítero') pass++; else { fail++; console.log('✗ cargo na lista', lc.rows) }

  // Link do púlpito
  const asAnon = async (sql, params=[]) => { await db.exec(`reset role; select set_config('request.jwt.claim.sub','',false); set role anon;`); try { return await db.query(sql, params) } finally { await db.exec('reset role') } }
  const anonOk = async (name, sql, p) => { try { const r = await asAnon(sql, p); pass++; return r } catch(e){ fail++; console.log('✗ esperado OK (anon):', name, '-', e.message) } }
  const anonKo = async (name, sql, p, msg) => { try { await asAnon(sql, p); fail++; console.log('✗ esperado BLOQUEIO (anon):', name) } catch(e){ if (!msg || e.message.includes(msg)) pass++; else { fail++; console.log('✗ erro inesperado (anon):', name, e.message) } } }
  await ko('membro (sem acesso especial) não cria link', 'media', `insert into pulpit_links default values`)
  const lk = await ok('recepção cria link', 'recep', `insert into pulpit_links default values returning token`)
  const tok = lk.rows[0].token
  if (/^[0-9a-f]{64}$/.test(tok)) pass++; else { fail++; console.log('✗ token', tok) }
  const pv = await anonOk('anon lê visitantes pelo link', `select * from pulpit_link_visitors($1)`, [tok])
  if (pv && pv.rows.length >= 3 && pv.rows.every(r => !('created_by' in r))) pass++; else { fail++; console.log('✗ visitantes via link', pv && pv.rows.length) }
  const vid = pv.rows.find(r => !r.presented).id
  await anonOk('anon marca apresentado pelo link', `select pulpit_link_set_presented($1,$2,true)`, [tok, vid])
  const chk = await db.query(`select presented from visitors where id=$1`, [vid]); if (chk.rows[0].presented) pass++; else { fail++; console.log('✗ marcar via link') }
  await anonKo('token inventado', `select * from pulpit_link_visitors($1)`, ['0'.repeat(64)], 'LINK_INVALIDO')
  await anonKo('anon não lê a tabela visitors', `select * from visitors`)
  await anonKo('anon não lê a tabela de links', `select * from pulpit_links`)
  await anonKo('anon não chama função interna', `select pulpit_link_date($1)`, [tok])
  await db.query(`insert into visitors(service_date,names,has_congregation,is_invited) values (current_date - 3,'Antigo',false,false)`)
  const old = await db.query(`select id from visitors where names='Antigo'`)
  await anonKo('link não mexe em visitante de outro dia', `select pulpit_link_set_presented($1,$2,true)`, [tok, old.rows[0].id], 'VISITANTE_NAO_ENCONTRADO')
  await db.query(`update pulpit_links set expires_at = now() - interval '1 minute' where token=$1`, [tok])
  await anonKo('link expirado', `select * from pulpit_link_visitors($1)`, [tok], 'LINK_EXPIRADO')
  await db.query(`update pulpit_links set expires_at = now() + interval '1 hour' where token=$1`, [tok])
  await ok('recepção cancela link', 'recep', `update pulpit_links set revoked_at = now() where token='${tok}'`)
  await anonKo('link cancelado', `select * from pulpit_link_visitors($1)`, [tok], 'LINK_CANCELADO')

  // Mural
  await ok('mídia publica festividade com data', 'media2', `insert into announcements(title,is_festivity,event_date,reels_url) values ('Festa',true,current_date+7,'https://instagram.com/reel/x')`)
  await ko('festividade sem data', 'media2', `insert into announcements(title,is_festivity) values ('Sem data',true)`)
  await ko('link não-https', 'media2', `insert into announcements(title,gallery_url) values ('X','http://drive.google.com')`)
  await ok('membro lê o mural', 'member', `select * from announcements`)
  await ko('membro não edita aviso', 'leader2', `update announcements set title='hack'`)

  // Cultos fixos
  const sc = await as('member', `select id, name from service_schedules order by sort`)
  if (sc && sc.rows.length === 5) pass++; else { fail++; console.log('✗ programação inicial', sc && sc.rows.length) }
  const ceia = sc.rows.find((r) => r.name === 'Santa Ceia').id
  await ko('membro não troca banner', 'leader2', `insert into service_banner_changes(schedule_id,starts_on,only_that_day,banner_url) values ('${ceia}','2027-01-16',true,'https://x/y.jpg')`)
  await ok('mídia troca banner só do dia', 'media2', `insert into service_banner_changes(schedule_id,starts_on,only_that_day,banner_url) values ('${ceia}','2027-01-16',true,'https://x/y.jpg')`)
  await ok('mídia troca daqui pra frente', 'media2', `insert into service_banner_changes(schedule_id,starts_on,only_that_day,banner_url) values ('${ceia}','2027-01-16',false,'https://x/z.jpg')`)
  await ko('cancelar só vale para o dia', 'media2', `insert into service_banner_changes(schedule_id,starts_on,only_that_day,cancelled) values ('${ceia}','2027-02-20',false,true)`)
  await ok('mídia cancela um dia', 'media2', `insert into service_banner_changes(schedule_id,starts_on,only_that_day,cancelled) values ('${ceia}','2027-02-20',true,true)`)
  await ko('líder não altera a programação', 'leader2', `update service_schedules set start_time='20:00' where id='${ceia}'`)
  await ok('admin altera a programação', 'admin', `update service_schedules set start_time='19:00' where id='${ceia}'`)
  await ok('admin cria culto fixo', 'admin', `insert into service_schedules(name,weekday,start_time,banner_url) values ('Culto de Missões',4,'19:30','/banners/ebd.jpg') returning id`)
  await ko('líder não cria culto fixo', 'leader2', `insert into service_schedules(name,weekday,start_time) values ('Outro',4,'19:30')`)
  await ok('admin exclui culto fixo', 'admin', `delete from service_schedules where name='Culto de Missões' returning id`)
  await anonKo('anônimo não lê programação', `select * from service_schedules`)

  // Agenda reservada + pastor
  await db.exec(`update profiles set roles='{pastor}' where id='${U.pastor}'; update profiles set roles='{leader}', departments='{creio}' where id='${U.leader2}'; update profiles set departments='{umadeb}' where id='${U.recep}'`)
  const pc = await as('pastor', `select count(*)::int c from calendar_events`)
  const ac = await as('admin', `select count(*)::int c from calendar_events`)
  if (pc.rows[0].c === ac.rows[0].c && ac.rows[0].c > 0) pass++; else { fail++; console.log('✗ pastor vê tudo', pc.rows, ac.rows) }
  await ok('líder pede evento reservado', 'leader', `insert into calendar_events(title,department,event_date,shift,visibility,visible_to) values ('Reunião interna','creio',${d(30)},'noite','departments','{creio,umadeb}')`)
  await ko('reservado sem departamento', 'leader', `insert into calendar_events(title,department,event_date,shift,visibility) values ('X','creio',${d(30)},'noite','departments')`)
  await ko('líder não marca como pendente', 'leader', `insert into calendar_events(title,department,event_date,shift,status) values ('Y','creio',${d(30)},'noite','requested')`)
  const seeCreio = await as('leader2', `select count(*)::int c from calendar_events where title='Reunião interna'`)
  const seeUmadeb = await as('recep', `select count(*)::int c from calendar_events where title='Reunião interna'`)
  const seeOther = await as('member', `select count(*)::int c from calendar_events where title='Reunião interna'`)
  if (seeCreio.rows[0].c === 1 && seeUmadeb.rows[0].c === 1 && seeOther.rows[0].c === 0) pass++; else { fail++; console.log('✗ visibilidade por departamento', seeCreio.rows, seeUmadeb.rows, seeOther.rows) }
  await ko('pastor não altera evento', 'pastor', `update calendar_events set title='x' where title='Reunião interna' returning id`)
  await ko('pastor não exclui evento', 'pastor', `delete from calendar_events where title='Reunião interna' returning id`)
  await ko('outro líder não exclui', 'leader2', `delete from calendar_events where title='Reunião interna' returning id`)
  await ko('líder não muda os próprios departamentos', 'leader2', `update profiles set departments='{ufadeb}' where id='${U.leader2}'`)
  await ok('pastor vê visitantes', 'pastor', `select * from visitors`)
  await ok('líder exclui o próprio evento', 'leader', `delete from calendar_events where title='Reunião interna'`)
  const pm = await as('pastor', `select count(*)::int c from media_requests`)
  if (pm.rows[0].c > 0) pass++; else { fail++; console.log('✗ pastor vê briefings') }
  await ko('pastor não move kanban', 'pastor', `update media_requests set status='delivered' returning id`)
  const sp = await as('pastor', `select (select count(*) from admin_requests)::int r, (select count(*) from admin_request_notes)::int n`)
  if (sp.rows[0].r > 0 && sp.rows[0].n > 0) pass++; else { fail++; console.log('✗ pastor vê solicitações', sp.rows) }
  await ko('pastor não aprova solicitação', 'pastor', `update admin_requests set status='completed' returning id`)
  const ar2 = await ok('líder abre outra', 'leader', `insert into admin_requests(department,category,title,details) values ('creio','Compra','Microfone','1 microfone') returning id`)
  await ko('outro líder não cancela', 'leader2', `delete from admin_requests where id='${ar2.rows[0].id}' returning id`)
  await ok('líder cancela pendente', 'leader', `delete from admin_requests where id='${ar2.rows[0].id}' returning id`)
  await ko('líder não cancela aprovada', 'leader', `delete from admin_requests where status='approved' returning id`)
  await ok('admin exclui evento de qualquer um', 'admin', `delete from calendar_events where title='Chá'`)

  // Administrativo da igreja (office)
  await db.exec(`update profiles set roles='{office}' where id='${U.office}'`)
  const ar3 = await ok('líder abre pedido p/ administrativo', 'leader', `insert into admin_requests(department,category,title,details) values ('creio','Compra','Cadeiras','10 cadeiras') returning id`)
  await ok('administrativo vê todos os pedidos', 'office', `select * from admin_requests where id='${ar3.rows[0].id}'`)
  await ok('administrativo aprova', 'office', `update admin_requests set status='approved', admin_notes='Ok' where id='${ar3.rows[0].id}' returning id`)
  await ok('administrativo comenta', 'office', `insert into admin_request_notes(request_id,note,author_id) values ('${ar3.rows[0].id}','Comprado','${U.office}')`)
  await ko('mídia não aprova pedido', 'media2', `update admin_requests set status='completed' where id='${ar3.rows[0].id}' returning id`)
  await ok('líder marca reservado', 'leader', `insert into calendar_events(title,department,event_date,shift,visibility,visible_to) values ('Reservado','creio',${d(40)},'noite','departments','{creio}')`)
  const mc = await as('media2', `select count(*)::int c from calendar_events where title='Reservado'`)
  const oc = await as('office', `select count(*)::int c from calendar_events where title='Reservado'`)
  if (mc.rows[0].c === 1 && oc.rows[0].c === 0) pass++; else { fail++; console.log('✗ mídia vê reservado / administrativo não', mc.rows, oc.rows) }
  await ko('administrativo não altera agenda', 'office', `update calendar_events set event_date=${d(41)} where title='Reservado' returning id`)
  await ok('mídia altera evento de líder', 'media2', `update calendar_events set event_date=${d(41)} where title='Reservado' returning id`)
  await ok('mídia exclui evento', 'media2', `delete from calendar_events where title='Reservado' returning id`)
  await ko('administrativo não cria culto fixo', 'office', `insert into service_schedules(name,weekday,start_time) values ('Culto de Jovens',5,'20:00')`)
  await ok('mídia cria culto fixo', 'media2', `insert into service_schedules(name,weekday,start_time) values ('Culto de Jovens',5,'20:00') returning id`)
  await ok('administrativo envia imagem em avisos/', 'office', `insert into storage.objects(bucket_id,name) values ('posters','avisos/a.jpg')`)
  await ko('administrativo não envia fora de avisos/', 'office', `insert into storage.objects(bucket_id,name) values ('posters','cultos/a.jpg')`)
  // Pedidos de aviso
  const mrq = await ok('administrativo pede aviso', 'office', `insert into mural_requests(title,details,event_date) values ('Assembleia','Assembleia geral domingo',${d(5)}) returning id`)
  await ko('líder não pede aviso', 'leader', `insert into mural_requests(title,details) values ('X','Detalhes aqui')`)
  await ko('administrativo não se auto-publica', 'office', `update mural_requests set status='published' returning id`)
  const lm = await as('leader', `select count(*)::int c from mural_requests`)
  if (lm.rows[0].c === 0) pass++; else { fail++; console.log('✗ líder não vê pedidos de aviso') }
  await ok('mídia publica pedido', 'media2', `update mural_requests set status='published', handled_by=auth.uid() where id='${mrq.rows[0].id}' returning id`)
  await ko('não cancela pedido já publicado', 'office', `delete from mural_requests where id='${mrq.rows[0].id}' returning id`)
  // Novos convertidos
  await ok('administrativo cadastra convertido', 'office', `insert into new_converts(full_name,phone,wants_visit) values ('Maria Silva','11987654321',true)`)
  await ok('recepção cadastra convertido', 'recep', `insert into new_converts(full_name,decision) values ('João Souza','reconciled')`)
  await ko('telefone inválido', 'office', `insert into new_converts(full_name,phone) values ('X Y','abc')`)
  await ko('membro não cadastra convertido', 'member', `insert into new_converts(full_name) values ('Z W')`)
  const rc = await as('recep', `select count(*)::int c from new_converts`)
  const mdc = await as('media2', `select count(*)::int c from new_converts`)
  const pc2 = await as('pastor', `select count(*)::int c from new_converts`)
  const occ2 = await as('office', `select count(*)::int c from new_converts`)
  if (rc.rows[0].c === 0 && mdc.rows[0].c === 0 && pc2.rows[0].c === 2 && occ2.rows[0].c === 2) pass++; else { fail++; console.log('✗ quem vê convertidos', rc.rows, mdc.rows, pc2.rows, occ2.rows) }
  await ok('administrativo acompanha', 'office', `update new_converts set status='following', followup_notes='Liguei' where full_name='Maria Silva' returning id`)
  await ko('pastor não altera convertido', 'pastor', `update new_converts set status='integrated' returning id`)
  await ko('administrativo não dá acessos', 'office', `update profiles set roles='{admin}' where id='${U.office}'`)
  await ko('administrativo não publica no mural', 'office', `insert into announcements(title) values ('x')`)

  // Fale com a Secretaria
  await ok('membro salva telefone no perfil', 'member', `update profiles set phone='11912345678' where id=auth.uid()`)
  await ko('telefone inválido no perfil', 'member', `update profiles set phone='123' where id=auth.uid()`)
  const sm = await ok('membro fala com a secretaria', 'member', `insert into secretary_messages(full_name,phone,topic,message) values ('Fulano','11912345678','Dúvida','Como pego minha carta?') returning id`)
  await ko('sem telefone não envia', 'member', `insert into secretary_messages(full_name,topic,message) values ('Fulano','Dúvida','Mensagem aqui')`)
  await ko('não envia já respondida', 'member', `insert into secretary_messages(full_name,phone,topic,message,status,reply) values ('Fulano','11912345678','Dúvida','Mensagem aqui','answered','ok')`)
  const ls = await as('leader2', `select count(*)::int c from secretary_messages`)
  const os = await as('office', `select count(*)::int c from secretary_messages`)
  if (ls.rows[0].c === 0 && os.rows[0].c === 1) pass++; else { fail++; console.log('✗ quem vê mensagens da secretaria', ls.rows, os.rows) }
  await ko('membro não se responde', 'member', `update secretary_messages set status='answered', reply='x' returning id`)
  await ok('administrativo responde', 'office', `update secretary_messages set status='answered', reply='Passe na secretaria domingo', replied_by=auth.uid(), replied_at=now() where id='${sm.rows[0].id}' returning id`)
  await ko('membro não apaga respondida', 'member', `delete from secretary_messages where id='${sm.rows[0].id}' returning id`)
  await ko('pastor não responde', 'pastor', `update secretary_messages set reply='y' returning id`)

  // Pedidos para a mídia (festividade/evento/aviso) e avisos no púlpito
  await ok('líder pede evento sem tema', 'leader', `insert into media_requests(kind,department,event_name,event_date,event_time,formats,notes) values ('evento','creio','Passeio',${d(45)},'09:00','{feed_4_5}','Passeio no parque')`)
  await ko('festividade sem tema', 'leader', `insert into media_requests(kind,department,event_name,event_date,event_time,formats) values ('festividade','creio','Festa',${d(45)},'19:00','{feed_4_5}')`)
  {
    const ev = await ok('líder pede evento com 6 dias', 'leader', `insert into media_requests(kind,department,event_name,event_date,event_time,formats,notes) values ('evento','creio','Ensaio',${d(6)},'19:00','{feed_4_5}','Ensaio geral') returning id`)
    const eu = await as('leader', `select is_urgent from media_requests where id = '${ev.rows[0].id}'`)
    if (eu.rows[0].is_urgent === false) pass++; else { fail++; console.log('✗ evento perto da data não vira urgência', eu.rows) }
  }
  await ko('evento sem descrição', 'leader', `insert into media_requests(kind,department,event_name,event_date,event_time,formats) values ('evento','creio','X',${d(45)},'19:00','{feed_4_5}')`)
  await ok('administrativo pede festividade', 'office', `insert into media_requests(department,event_name,event_date,event_time,theme,verse,confirmed_names,formats,read_on_pulpit) values ('Igreja','Aniversário da igreja',${d(50)},'19:00','Tema','Sl 23','Pr. Y','{stories_9_16}',true)`)
  await ko('pastor não pede à mídia', 'pastor', `insert into media_requests(kind,department,event_name,event_date,event_time,formats,notes) values ('evento','x','X',${d(45)},'09:00','{feed_4_5}','Detalhes')`)
  await ok('líder pede aviso só para o púlpito', 'leader', `insert into mural_requests(title,details,show_on_mural,read_on_pulpit) values ('Oração','Orem pelo irmão João',false,true)`)
  await ko('aviso sem destino', 'leader', `insert into mural_requests(title,details,show_on_mural,read_on_pulpit) values ('X','Detalhes aqui',false,false)`)
  await ok('líder envia imagem do aviso', 'leader', `insert into storage.objects(bucket_id,name) values ('posters','avisos/b.jpg')`)
  await ok('mídia publica aviso só no púlpito', 'media2', `insert into announcements(title,description,show_on_mural,show_on_pulpit) values ('Oração pelo irmão João','Orem por ele',false,true)`)
  await ok('mídia publica aviso no púlpito com data', 'media2', `insert into announcements(title,event_date,show_on_pulpit) values ('Santa Ceia especial',current_date+3,true)`)
  await ok('mídia publica aviso só no mural', 'media2', `insert into announcements(title) values ('Só mural')`)
  const pann = await as('member', `select title from pulpit_announcements(current_date)`)
  const titles = pann.rows.map((r) => r.title)
  if (titles.includes('Oração pelo irmão João') && titles.includes('Santa Ceia especial') && !titles.includes('Só mural')) pass++; else { fail++; console.log('✗ avisos do púlpito', titles) }
  const lk2 = await ok('recepção cria outro link', 'recep', `insert into pulpit_links default values returning token`)
  const pla = await anonOk('anon lê avisos pelo link', `select * from pulpit_link_announcements($1)`, [lk2.rows[0].token])
  if (pla && pla.rows.length >= 2) pass++; else { fail++; console.log('✗ avisos pelo link', pla && pla.rows.length) }
  await anonKo('link inválido não lê avisos', `select * from pulpit_link_announcements($1)`, ['x'], 'LINK_INVALIDO')
  await anonKo('anon não chama pulpit_announcements', `select * from pulpit_announcements(current_date)`)


  // Notificações (Web Push)
  {
    const { createHash } = await import('node:crypto')
    const tok = 'push:segredo-de-teste'
    const hash = createHash('sha256').update(tok).digest('hex')
    const pk = 'B' + 'a'.repeat(86)
    await ko('líder não configura notificações', 'leader', `select push_setup('${pk}', '${hash}')`)
    await ok('admin configura notificações', 'admin', `select push_setup('${pk}', '${hash}')`)
    await ko('ninguém lê push_config direto', 'admin', `select * from push_config`)
    const pub = await as('member', `select push_public_key() as k`)
    if (pub.rows[0].k === pk) pass++; else { fail++; console.log('✗ chave pública', pub.rows) }
    await anonKo('anon não pega a chave pública', `select push_public_key()`)
    await ok('membro ativa notificações', 'member', `select push_subscribe('https://push.exemplo/m1', '${'p'.repeat(40)}', '${'a'.repeat(16)}', 'iPhone')`)
    await ok('mídia ativa notificações', 'media2', `select push_subscribe('https://push.exemplo/x1', '${'p'.repeat(40)}', '${'a'.repeat(16)}')`)
    await ko('não grava inscrição direto', 'member', `insert into push_subscriptions(endpoint,p256dh,auth) values ('https://push.exemplo/z', '${'p'.repeat(40)}', '${'a'.repeat(16)}')`)
    const own = await as('member', `select endpoint from push_subscriptions`)
    if (own.rows.length === 1 && own.rows[0].endpoint === 'https://push.exemplo/m1') pass++; else { fail++; console.log('✗ dono vê só as suas', own.rows) }
    const other = await as('office', `select endpoint from push_subscriptions`)
    if (other.rows.length === 0) pass++; else { fail++; console.log('✗ outro não vê inscrições', other.rows) }
    await ko('token errado não lista aparelhos', 'leader', `select * from push_targets('errado', '{media}', '{}')`)
    const tg = await ok('servidor lista aparelhos da mídia', 'leader', `select * from push_targets('${tok}', '{media}', '{}')`)
    if (tg && tg.rows.length === 1 && tg.rows[0].endpoint === 'https://push.exemplo/x1') pass++; else { fail++; console.log('✗ alvos da mídia', tg && tg.rows) }
    const tu = await ok('servidor lista aparelhos de um usuário', 'media2', `select * from push_targets('${tok}', '{}', '{${U.member}}', '${U.media2}')`)
    if (tu && tu.rows.length === 1) pass++; else { fail++; console.log('✗ alvo por usuário', tu && tu.rows) }
    const ce = await ok('líder marca evento reservado', 'leader2', `insert into calendar_events(title,department,event_date,shift,visibility,visible_to) values ('Reservado','x',${d(33)},'noite','departments','{x}') returning id`)
    const mine = await ok('líder marca evento no mesmo turno', 'leader', `insert into calendar_events(title,department,event_date,shift) values ('Ensaio','y',${d(33)},'noite') returning id`)
    const cc = await as('leader', `select calendar_clash_count('${mine.rows[0].id}') as n`)
    if (cc.rows[0].n === 1) pass++; else { fail++; console.log('✗ conta choque com evento reservado', cc.rows) }
    await ko('outro líder não consulta choque de evento alheio', 'leader', `select calendar_clash_count('${ce.rows[0].id}')`)
    await ok('servidor esquece aparelho', 'leader', `select push_forget('${tok}', 'https://push.exemplo/x1')`)
    await ok('trocar a chave limpa aparelhos', 'admin', `select push_setup('${'C' + 'b'.repeat(86)}', '${hash}')`)
    const left = await as('member', `select count(*)::int as n from push_subscriptions`)
    if (left.rows[0].n === 0) pass++; else { fail++; console.log('✗ limpeza ao trocar chave', left.rows) }

    // Lembretes do dia
    await ok('admin põe líder2 na UMADEB', 'admin', `update profiles set departments='{umadeb}' where id='${U.leader2}'`)
    await db.exec(`insert into service_schedules(name,department,weekday,start_time) values ('Culto UMADEB','umadeb', extract(dow from ${d(1)})::int, '19:30');
      insert into announcements(title,event_date,event_time,is_festivity,department) values ('Festa da UMADEB', ${d(1)}, '19:00', true, 'umadeb');`)
    await ok('líder ativa notificações', 'leader2', `select push_subscribe('https://push.exemplo/l2', '${'p'.repeat(40)}', '${'a'.repeat(16)}')`)
    await ok('membro ativa de novo', 'member', `select push_subscribe('https://push.exemplo/m2', '${'p'.repeat(40)}', '${'a'.repeat(16)}')`)
    await ok('mídia ativa de novo', 'media2', `select push_subscribe('https://push.exemplo/x2', '${'p'.repeat(40)}', '${'a'.repeat(16)}')`)
    await anonKo('token errado não pega lembretes', `select push_daily_reminders('errado')`)
    await ko('ninguém lê o histórico de lembretes', 'admin', `select * from push_reminder_log`)
    const rem = await anonOk('tarefa diária pega os lembretes', `select push_daily_reminders($1) as j`, [tok])
    const items = rem ? rem.rows[0].j.items : []
    const byKind = (k) => items.filter((i) => i.kind === k)
    const lv = byKind('louvores'), fe = byKind('festa'), mi = byKind('midia')
    if (lv.length === 1 && lv[0].department === 'umadeb' && lv[0].targets.length === 1 && lv[0].targets[0].endpoint === 'https://push.exemplo/l2') pass++; else { fail++; console.log('✗ lembrete de louvores', JSON.stringify(lv)) }
    if (fe.length === 1 && fe[0].targets.length === 3) pass++; else { fail++; console.log('✗ lembrete de festividade', JSON.stringify(fe)) }
    if (mi.length === 1 && mi[0].count >= 1 && mi[0].targets.length === 1 && mi[0].targets[0].endpoint === 'https://push.exemplo/x2') pass++; else { fail++; console.log('✗ lembrete da mídia', JSON.stringify(mi)) }
    if (rem && rem.rows[0].j.public_key) pass++; else { fail++; console.log('✗ chave pública nos lembretes') }
    const again = await anonOk('rodar de novo não repete', `select push_daily_reminders($1) as j`, [tok])
    if (again && again.rows[0].j.items.length === 0) pass++; else { fail++; console.log('✗ lembretes repetidos', again && JSON.stringify(again.rows[0].j.items)) }
    // Culto sem departamento: lembrete para os departamentos da lista (desligado enquanto vazia)
    await db.exec(`insert into service_schedules(name,weekday,start_time) values ('Culto Teste Família', extract(dow from ${d(2)})::int, '18:00');`)
    await ok('mídia liga lembrete do culto para UMADEB/CREIO', 'media', `update service_schedules set setlist_departments='{umadeb,creio}' where name='Culto Teste Família' returning id`)
    await ko('lista com departamento inválido', 'media', `update service_schedules set setlist_departments='{"UMA DEB"}' where name='Culto Teste Família' returning id`)
    await ok('admin põe líder no CREIO', 'admin', `update profiles set departments='{creio}' where id='${U.leader}'`)
    await ok('líder do CREIO ativa notificações', 'leader', `select push_subscribe('https://push.exemplo/l1', '${'p'.repeat(40)}', '${'a'.repeat(16)}')`)
    await db.exec(`insert into service_schedules(name,weekday,start_time,setlist_departments) values ('Culto Teste Amanhã', extract(dow from ${d(1)})::int, '18:00', '{creio}');`)
    const fam = await anonOk('lembrete para departamento da lista', `select push_daily_reminders($1) as j`, [tok])
    const fl = fam ? fam.rows[0].j.items.filter((i) => i.kind === 'louvores') : []
    if (fl.length === 1 && fl[0].department === 'creio' && fl[0].targets.length === 1 && fl[0].targets[0].endpoint === 'https://push.exemplo/l1') pass++; else { fail++; console.log('✗ lembrete pela lista do culto', JSON.stringify(fl)) }
    await anonOk('servidor (sem login) esquece aparelho', `select push_forget($1, 'https://push.exemplo/l2')`, [tok])
  }

  console.log(`\n${pass} passaram, ${fail} falharam`)
  if (fail > 0) process.exit(1)
}
