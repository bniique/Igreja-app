const { createClient } = require('../../node_modules/@supabase/supabase-js');
const sb = createClient('http://localhost:54321', process.env.SUPABASE_LOCAL_SECRET_KEY, { auth: { persistSession: false } });
const users = [
  ['admin','Bruno Lima'],['membro','Maria Souza'],['recepcao','Rita Oliveira'],['lider','Lucas Andrade'],['lider2','Carla Mendes'],
  ['midia','Mateus Costa'],['projecao','Paulo Ramos'],['pastor','Pr. José Almeida'],['office','Ana Ribeiro'],
];
(async () => {
  for (const [u, name] of users) {
    const { data, error } = await sb.auth.admin.createUser({ email: `${u}@teste.local`, password: 'teste1234', email_confirm: true, user_metadata: { full_name: name } });
    console.log(u, error ? error.message : data.user.id);
  }
})();
