set session_replication_role = replica;
update profiles p set roles = r.roles::app_role[], departments = r.deps::text[], department = r.dep, phone = '11999990000'
from (values
 ('admin@teste.local','{admin}','{}',null),
 ('membro@teste.local','{member}','{}',null),
 ('recepcao@teste.local','{member,reception}','{}',null),
 ('lider@teste.local','{member,leader}','{umadeb}','umadeb'),
 ('lider2@teste.local','{member,leader}','{creio}','creio'),
 ('midia@teste.local','{member,media}','{}',null),
 ('projecao@teste.local','{member,projection}','{}',null),
 ('pastor@teste.local','{member,pastor}','{}',null),
 ('office@teste.local','{member,office}','{}',null)
) as r(email, roles, deps, dep)
join auth.users u on u.email = r.email
where p.id = u.id;
set session_replication_role = origin;
select u.email, p.full_name, p.roles, p.departments from profiles p join auth.users u on u.id=p.id order by 1;
