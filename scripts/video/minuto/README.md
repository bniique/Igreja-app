# Vídeo de 1 minuto ("olha que legal")

Vídeo vertical (1080×1920, 60 s, sem música), em tom leve, com telas **reais** do app animadas.
Feito porque o vídeo longo (3:51) ficou "empresarial" demais e o pastor tem pouco tempo.

## Como gerar
1. Supabase local + dados do vídeo e app local em `:3123` (ver `../README.md`). Antes das fotos: apague a "Família Silva"
   de hoje e deixe o João Pereira e os louvores de exemplo com a data de hoje (`church_today()`).
2. Numa pasta de trabalho com `montserrat.woff2`, `archivo.woff2`, `brasao.png`, `img/icon-192.png` e os cartazes
   (`img/*.jpg`): `node shots.cjs` (telas do celular) e `node projecao.cjs` (telão).
3. Copie `minuto.html` para a pasta e rode `node render.cjs preview` (fotos de conferência) ou `node render.cjs` (1800 quadros em `fr/`).
4. `ffmpeg -framerate 30 -i fr/%05d.jpg -f lavfi -i anullsrc=r=44100:cl=stereo -map 0:v -map 1:a -shortest -c:v libx264 -crf 20 -pix_fmt yuv420p -c:a aac -movflags +faststart video_1min.mp4`

## Cenas (segundos)
0 abertura · 4 app · 9 mural + WhatsApp · 14,5 programação · 19 recepção → púlpito · 27 telão boas-vindas ·
31,5 louvores → telão · 36,5 mídia · 41,5 notificações · 46 Bíblia e Harpa · 50,5 secretaria · 54,5 final.
