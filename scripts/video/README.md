# Vídeo de apresentação (gerado automaticamente)

Grava o app em tamanho de celular, cena por cena, com legendas, e junta tudo em MP4 (1080×1920, sem voz).
Roteiro e falas: `docs/roteiro-video.md`. **Nunca apontar para o Supabase da igreja**: tudo roda num Supabase local.

## Passo a passo
1. Supabase local (Docker): numa pasta temporária com cópia de `supabase/migrations`, rode
   `npx supabase start -x studio,edge-runtime,logflare,vector,imgproxy,mailpit,supavisor,postgres-meta`
   e depois `npx supabase db reset` (se o "ao vivo" não funcionar depois do reset: `docker restart supabase_realtime_<pasta>`).
2. Usuários e dados de exemplo (nesta pasta):
   `SUPABASE_LOCAL_SECRET_KEY=<chave secreta do supabase local, mostrada pelo supabase start> node mkusers.cjs` → `psql $DB -f roles.sql` → gere `fundo.jpg` (fundo azul do telão), envie ao bucket
   `backgrounds` em `video/fundo.jpg` → `psql $DB -f seed_video.sql` (usa `supabase/exemplo_video.sql`, os 4 cartazes reais).
   Para o card de notificações aparecer, grave uma chave pública qualquer (P-256) em `push_config`.
3. Copie para esta pasta: `public/brand/brasao.png`, `public/icons/icon-512.png` e as fontes Montserrat e Archivo
   (Google Fonts, licença OFL) como `montserrat.woff2` / `archivo.woff2`.
4. Build local: `NEXT_PUBLIC_SUPABASE_URL=http://localhost:54321 NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<chave local> npm run build`
   e `npx next start -p 3123`.
5. Grave cada cena: `node s01.cjs` … `node s10.cjs` (s09a e s09b). Confira com `./sheet.sh s01 8` (gera `s01.mp4` + folha de quadros).
6. Junte: lista `file 's01.mp4'` … em `list.txt` e
   `ffmpeg -f concat -safe 0 -i list.txt -f lavfi -i anullsrc -map 0:v -map 1:a -shortest -c:v libx264 -crf 20 -pix_fmt yuv420p -c:a aac video_app.mp4`.

## Como funciona
- `stage.html`: o "palco" (brasão no topo, etiqueta da cena, celular no meio, legenda embaixo). O app roda dentro de um iframe ampliado.
- `lib.cjs`: abre o palco, faz login do perfil da cena, grava os quadros pelo Chrome (JPEG de alta qualidade) e mostra o "toque" na tela.
  Simula app instalado e notificações (sem enviar nada de verdade). Links externos (WhatsApp, Bíblia, Harpa) viram um cartão explicativo.
- `home.html` / `lock.html`: tela inicial e tela bloqueada ilustrativas (cena 1 e 5).
