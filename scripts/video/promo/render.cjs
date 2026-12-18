// uso: node render.cjs v|h preview  -> stills;  node render.cjs v|h  -> todos os quadros
const { chromium } = require('playwright'); const fs = require('fs');
const [fmt, mode] = process.argv.slice(2); const V = fmt === 'v';
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: V ? { width: 1080, height: 1920 } : { width: 1920, height: 1080 } });
  p.on('pageerror', e => console.log('ERR', e.message));
  await p.goto('file://' + __dirname + '/promo.html?f=' + fmt);
  await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(500);
  const shot = async (t, path) => { await p.evaluate(t => render(t), t); await p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))); await p.screenshot({ path, type: 'jpeg', quality: 92 }); };
  if (mode === 'preview') {
    const ts = (process.argv[4] || '1.8,5.4,8,9.6,12.5,16.6,20,23.8,27,30.5,34,38').split(',').map(Number);
    for (const t of ts) await shot(t, `pv_${fmt}_${t}.jpg`);
  } else {
    const dir = `fr_${fmt}`; fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir);
    const dur = await p.evaluate(() => DUR), fps = 30;
    for (let i = 0; i < dur * fps; i++) await shot(i / fps, `${dir}/${String(i).padStart(5, '0')}.jpg`);
  }
  await b.close();
})();
