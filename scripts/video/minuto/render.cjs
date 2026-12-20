// uso: node render.cjs preview [t1,t2,...] -> fotos de conferência;  node render.cjs -> todos os quadros em ./fr
// Rode na pasta que tem minuto.html, img/, brasao.png e as fontes.
const { chromium } = require('playwright'); const fs = require('fs');
const [mode, list] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  p.on('pageerror', (e) => console.log('ERR', e.message));
  await p.goto('file://' + process.cwd() + '/minuto.html');
  await p.evaluate(() => document.fonts.ready);
  await p.evaluate(() => Promise.all([...document.images].map((i) => i.complete ? 0 : new Promise((r) => { i.onload = i.onerror = r; }))));
  await p.waitForTimeout(500);
  const shot = async (t, path) => { await p.evaluate((t) => render(t), t); await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); await p.screenshot({ path, type: 'jpeg', quality: 92 }); };
  if (mode === 'preview') {
    for (const t of (list || '2,6,10.5,13,17.5,21,24.5,29,35,39.5,44.5,48,52.5,56,59.5').split(',').map(Number)) await shot(t, `pv_${t}.jpg`);
  } else {
    fs.rmSync('fr', { recursive: true, force: true }); fs.mkdirSync('fr');
    const dur = await p.evaluate(() => DUR), fps = 30;
    for (let i = 0; i < dur * fps; i++) await shot(i / fps, `fr/${String(i).padStart(5, '0')}.jpg`);
  }
  await b.close();
})();
