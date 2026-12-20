# Configurar "Esqueci minha senha" e "Entrar com Google"

> ✅ Configurado em 20/12/2026 (e-mail pelo Gmail da mídia, código de 6 números, Google publicado).
> O código já está pronto no app. Faltam só estas configurações, feitas uma vez pelo administrador.
> **Nenhuma senha ou chave vai pelo chat**: tudo é colado direto no Supabase.

## Parte 1: envio de e-mails (necessário para o "Esqueci minha senha")

O Supabase grátis só manda e-mail para quem é da equipe do projeto. Para chegar aos membros, use um Gmail da igreja.

1. **No Gmail da igreja** (ex.: o e-mail da secretaria ou da mídia):
   - Ative a **Verificação em duas etapas**: myaccount.google.com → Segurança.
   - Crie uma **Senha de app**: myaccount.google.com/apppasswords → nome "Supabase" → **Criar**. Aparece uma senha de 16 letras. Não feche ainda.
2. **No Supabase** (supabase.com → projeto da igreja):
   - **Authentication → Emails → SMTP Settings** → ligue **Enable custom SMTP**:
     - Sender email: o Gmail da igreja
     - Sender name: `AD Belém 06`
     - Host: `smtp.gmail.com`
     - Port: `465`
     - Username: o Gmail da igreja
     - Password: a senha de app de 16 letras
   - **Save**.
3. **Ainda em Authentication → Emails → Templates → Reset Password**:
   - Subject: `Seu código para criar uma senha nova`
   - Body: apague o que estiver lá e cole o conteúdo do arquivo `supabase/templates/recuperar-senha.html` (ele mostra o **código de números**, que a pessoa digita no app).
   - **Save**.

**Teste:** no app, toque em "Esqueci minha senha", digite seu e-mail e veja se o código chega (olhe o spam na primeira vez).

## Parte 2: Entrar com Google

1. **Google Cloud** (console.cloud.google.com, com o Gmail da igreja):
   - Crie um projeto: `AD Belem 06 App`.
   - Menu → **Google Auth Platform** → **Começar**:
     - Nome do app: `AD Belém 06`; e-mail de suporte: o Gmail da igreja.
     - Público: **Externo**.
     - Dados de contato: o Gmail da igreja. Aceite e **Criar**.
   - **Branding**: página inicial `https://igreja-app-seven-pi.vercel.app`, política de privacidade `https://igreja-app-seven-pi.vercel.app/privacidade`, domínios autorizados `igreja-app-seven-pi.vercel.app` e `vgokpkywernczbfxdjel.supabase.co` (sem isso o botão de publicar fica apagado).
   - **Público-alvo** → **Publicar app** (deixa "Em produção"; assim qualquer pessoa entra). Não coloque logo (logo exige verificação do Google).
   - **Clientes** → **Criar cliente**:
     - Tipo: **Aplicativo da Web**; nome: `App da igreja`.
     - Origens JavaScript autorizadas: `https://igreja-app-seven-pi.vercel.app`
     - URIs de redirecionamento autorizados: `https://vgokpkywernczbfxdjel.supabase.co/auth/v1/callback`
     - **Criar**. Aparecem o **ID do cliente** e a **Chave secreta**.
2. **No Supabase**:
   - **Authentication → Sign In / Providers → Google** → ligue, cole o **Client ID** e o **Client Secret** → **Save**.
   - **Authentication → URL Configuration**:
     - Site URL: `https://igreja-app-seven-pi.vercel.app`
     - Redirect URLs → **Add URL**: `https://igreja-app-seven-pi.vercel.app/auth/callback`

**Pronto:** o botão "Entrar com Google" aparece sozinho na tela de login (o app confere se o Google está ligado no Supabase). Não precisa mexer na Vercel.

**Teste:** entre com o Google num celular Android e num iPhone (de preferência já com o app instalado na tela de início).

## Observações
- Quem já tem conta com e-mail e senha e entra com o Google **do mesmo e-mail** cai na mesma conta (mesmos acessos).
- Quem entra pela primeira vez com o Google vira **membro**, como no cadastro normal, com o nome da conta Google.
- Na tela do Google aparece "prosseguir para vgokpkywernczbfxdjel.supabase.co". É normal (trocar exigiria domínio próprio e plano pago do Supabase).
