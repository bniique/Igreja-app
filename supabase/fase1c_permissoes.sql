-- Cole no SQL Editor do Supabase e execute uma vez (permissões para usuários logados).
-- =============================================================================
-- Permissões explícitas para usuários logados (role "authenticated").
-- Projetos Supabase recentes não concedem acesso automático a tabelas criadas
-- via SQL. As políticas de RLS continuam decidindo QUAIS linhas cada perfil
-- pode ler/alterar; estes GRANTs só permitem que as políticas sejam avaliadas.
-- =============================================================================

grant usage on schema public to authenticated;

grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
grant execute on all functions in schema public to authenticated;

-- Tabelas/funções criadas no futuro também recebem as permissões.
alter default privileges in schema public
  grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public
  grant usage, select on sequences to authenticated;
alter default privileges in schema public
  grant execute on functions to authenticated;

-- Visitantes sem login continuam sem acesso a nada.
revoke all on all tables in schema public from anon;
