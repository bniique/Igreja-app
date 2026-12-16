# AD Belém Jardim Monte Alegre — Gestão e Projeção

PWA mobile-first (Next.js 16 + Supabase) para mural, recepção de visitantes, mídia,
louvores, agenda e projeção de culto. Especificação completa em [`CLAUDE.md`](./CLAUDE.md).

## Como rodar

1. Crie um projeto no [Supabase](https://supabase.com).
2. Aplique as migrations de `supabase/migrations/` (em ordem):
   - com a CLI: `npx supabase link --project-ref <id>` e `npx supabase db push`; ou
   - cole cada arquivo no **SQL Editor** do painel.
3. Copie `.env.example` para `.env.local` e preencha URL e *publishable key*.
4. `npm install` e `npm run dev` → http://localhost:3000

### Primeiro administrador
Crie sua conta pela tela de login e, no SQL Editor do Supabase, rode:

```sql
update public.profiles set roles = '{admin}'
where id = (select id from auth.users where email = 'seu-email@exemplo.com');
```

Depois disso, as roles dos demais usuários podem ser ajustadas por um admin.

## Scripts

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | Build de produção |
| `npm run lint` | ESLint |
| `npm run typecheck` | Gera tipos de rota e roda `tsc` |
| `npm run test:db` | Testa migrations, RLS e regras de negócio num Postgres em memória |

## Estrutura

```
src/app/app/*          Interface mobile (membros, recepção, líderes, mídia, admin)
src/app/projecao/*     Controle do operador e saída do telão
src/lib/auth           Roles (RBAC) e sessão
src/lib/supabase       Clientes Supabase (browser, servidor, proxy)
supabase/migrations    Schema, RLS, Storage e Realtime
supabase/tests         Testes do banco (PGlite)
public/sw.js           Service worker do PWA
```
