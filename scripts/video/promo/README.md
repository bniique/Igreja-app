# Vídeo curto (≈40 s, estilo "uma palavra por cena")

Animação desenhada quadro a quadro (fundo escuro, palavras que saem do desfoque e telas reais do app).
Formatos: em pé 1080×1920 (`v`) e deitado 1920×1080 (`h`). Sem música (a pessoa coloca no CapCut/InShot/Instagram).

1. Com o app local e os dados do vídeo (ver `../README.md`), tire as telas: `node shots.cjs` (gera `img/*.png`, 1170×2532).
2. Copie para esta pasta: `brasao.png`, `fundo.jpg`, `montserrat.woff2`, `archivo.woff2`, e para `img/` os 4 cartazes de
   `public/exemplos/` e `public/icons/icon-192.png`.
3. Prévia: `node render.cjs v preview` (quadros soltos). Vídeo: `node render.cjs v` e `node render.cjs h` (1200 quadros cada),
   depois `ffmpeg -framerate 30 -i fr_v/%05d.jpg -c:v libx264 -crf 19 -pix_fmt yuv420p promo_v.mp4`.
4. Cenas, textos e tempos ficam na lista `S` de `promo.html`.
