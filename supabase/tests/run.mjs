// Aplica as migrations num Postgres em memória (PGlite) com stubs do Supabase
// (auth, storage, realtime) e roda os testes de RLS/regras de negócio.
// Uso: npm run test:db
import { PGlite } from '@electric-sql/pglite'
import { pg_trgm } from '@electric-sql/pglite/contrib/pg_trgm'
import { btree_gist } from '@electric-sql/pglite/contrib/btree_gist'
import { unaccent } from '@electric-sql/pglite/contrib/unaccent'
import fs from 'node:fs'
const dir = new URL('../migrations', import.meta.url).pathname
const db = new PGlite({ extensions: { pg_trgm, btree_gist, unaccent } })
await db.exec(`
create schema extensions;
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
grant usage on schema public, extensions to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
create schema auth; grant usage on schema auth to authenticated, anon;
create table auth.users (id uuid primary key, raw_user_meta_data jsonb, email text, last_sign_in_at timestamptz);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true),'')::uuid $$;
grant execute on function auth.uid() to authenticated, anon;
create schema storage; grant usage on schema storage to authenticated;
create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects (id uuid default gen_random_uuid(), bucket_id text, name text);
alter table storage.objects enable row level security;
create function storage.foldername(name text) returns text[] language sql as $$ select (string_to_array(name,'/'))[1:array_length(string_to_array(name,'/'),1)-1] $$;
create schema realtime; create table realtime.messages (topic text); alter table realtime.messages enable row level security;
create function realtime.topic() returns text language sql as $$ select current_setting('realtime.topic', true) $$;
create publication supabase_realtime;
`)
for (const f of fs.readdirSync(dir).sort()) {
  try { await db.exec(fs.readFileSync(`${dir}/${f}`, 'utf8')); console.log('OK', f) }
  catch (e) { console.error('FAIL', f, e.message); process.exit(1) }
}
const t = './rls.test.mjs'
if (t) await (await import(t)).default(db)
