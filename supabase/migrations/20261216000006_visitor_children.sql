-- Visitantes: nomes dos filhos (opcional), para o púlpito ler
-- "Fulano veio com os filhos X e Y".
alter table public.visitors
  add column if not exists children text
  check (children is null or length(trim(children)) between 1 and 200);
