const { chromium, devices } = require('playwright');
const fs = require('fs'); const path = require('path');
const D = __dirname; const BASE = 'http://localhost:3123';
const UA = devices['iPhone 13'].userAgent;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const MIME = { woff2: 'font/woff2', png: 'image/png', jpg: 'image/jpeg', html: 'text/html' };

async function routes(ctx) {
  await ctx.route(BASE + '/__v/**', r => { const f = path.join(D, r.request().url().split('/__v/')[1]); r.fulfill({ body: fs.readFileSync(f), contentType: MIME[f.split('.').pop()] }); });
  await ctx.route(BASE + '/__stage', r => r.fulfill({ body: fs.readFileSync(path.join(D, 'stage.html')), contentType: 'text/html' }));
  await ctx.route(BASE + '/__home', r => r.fulfill({ body: fs.readFileSync(path.join(D, 'home.html')), contentType: 'text/html' }));
  await ctx.route(BASE + '/__lock', r => r.fulfill({ body: fs.readFileSync(path.join(D, 'lock.html')), contentType: 'text/html' }));
  await ctx.route(/^https:\/\/(wa\.me|www\.bible\.com|apps\.apple\.com|play\.google\.com|www\.behance\.net)\//, r => { const u = r.request().url(); if (ctx._onPopup) ctx._onPopup(u); r.fulfill({ body: '', contentType: 'text/html' }); });
  await ctx.route('https://igreja-app-seven-pi.vercel.app/exemplos/**', r => r.fulfill({ body: fs.readFileSync('/home/user/igreja-app/public/exemplos/' + r.request().url().split('/').pop()), contentType: 'image/jpeg' }));
}

const INIT = () => {
  try { Object.defineProperty(navigator, 'standalone', { get: () => true }); } catch {}
  let sub = null;
  if (window.Notification) {
    let perm = 'default';
    try { Object.defineProperty(Notification, 'permission', { get: () => perm }); } catch {}
    Notification.requestPermission = async () => (perm = 'granted');
  }
  if (window.PushManager) {
    PushManager.prototype.getSubscription = async () => sub;
    PushManager.prototype.subscribe = async () => (sub = { options: {}, unsubscribe: async () => { sub = null; return true; }, toJSON: () => ({ endpoint: 'https://push.exemplo.test/' + Math.random().toString(36).slice(2), keys: { p256dh: 'B'.repeat(87), auth: 'A'.repeat(22) } }) });
  }
};

async function login(b, who) {
  const f = path.join(D, `state_${who}.json`);
  const ctx = await b.newContext({ userAgent: UA, viewport: { width: 390, height: 844 } });
  const p = await ctx.newPage();
  await p.goto(BASE + '/login'); await p.fill('#email', who + '@teste.local'); await p.fill('input[name=password]', 'teste1234');
  await Promise.all([p.waitForURL(u => !u.pathname.startsWith('/login')), p.click('button[type=submit]')]);
  await ctx.storageState({ path: f }); await ctx.close();
  return f;
}

/** Abre o palco e começa a gravar os quadros (CDP screencast, JPEG alta qualidade). */
async function scene(name, { who, local = {} } = {}) {
  const b = await chromium.launch({ args: ['--lang=pt-BR'], env: { ...process.env, LANG: 'pt_BR.UTF-8', LANGUAGE: 'pt_BR' } });
  const state = who ? await login(b, who) : undefined;
  if (state && Object.keys(local).length) {
    const j = JSON.parse(fs.readFileSync(state)); j.origins = [{ origin: BASE, localStorage: Object.entries(local).map(([name, value]) => ({ name, value })) }];
    fs.writeFileSync(state, JSON.stringify(j));
  }
  const ctx = await b.newContext({ viewport: { width: 1080, height: 1920 }, userAgent: UA, locale: 'pt-BR', timezoneId: 'America/Sao_Paulo', storageState: state, permissions: ['notifications'] });
  await routes(ctx); await ctx.addInitScript(INIT);
  const page = await ctx.newPage();
  page.on('pageerror', e => console.log('PAGEERR', e.message));
  const popups = [];
  ctx.on('page', async p => { setTimeout(() => p.close().catch(() => {}), 1500); });
  await page.goto(BASE + '/__stage');
  const dir = path.join(D, 'frames', name); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const frames = [];
  const cdp = await ctx.newCDPSession(page);
  let n = 0;
  cdp.on('Page.screencastFrame', async f => {
    const file = path.join(dir, String(n++).padStart(6, '0') + '.jpg');
    fs.writeFileSync(file, Buffer.from(f.data, 'base64'));
    frames.push({ file, t: f.metadata.timestamp });
    cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
  });
  let recording = false;
  const S = {
    page, ctx, b,
    sleep,
    popup() { return new Promise(res => { ctx._onPopup = u => { ctx._onPopup = null; res(u); }; }); },
    js: (fn, ...a) => page.evaluate(fn, ...a),
    async start() { await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: 1080, maxHeight: 1920, everyNthFrame: 1 }); recording = true; this.t0 = Date.now() / 1000; },
    frame(id = 'p1') { return page.frame({ name: id }); },
    async phone(src, id = 'p1', left = 173, top = 196, sc, label, w, h) {
      await page.evaluate(([i, s, l, t, sc, lb, w, h]) => stage.phone(i, s, l, t, sc, lb, w, h), [id, src, left, top, sc, label, w, h]);
      await sleep(300);
      const fr = page.frame({ name: id }); await fr.waitForLoadState('networkidle').catch(() => {}); return fr;
    },
    async go(url, id = 'p1') { const fr = page.frame({ name: id }); await fr.goto(BASE + url); await fr.waitForLoadState('networkidle').catch(() => {}); await sleep(400); },
    chip: t => page.evaluate(t => stage.chip(t), t),
    async cap(t, ms = 0) { await page.evaluate(t => stage.cap(t), t); if (ms) await sleep(ms); },
    cover: on => page.evaluate(on => stage.cover(on), on),
    overlay: h => page.evaluate(h => stage.overlay(h), h),
    title: h => page.evaluate(h => stage.title(h), h),
    async tap(loc, { wait = 350, after = 600, id = 'p1' } = {}) {
      await loc.waitFor({ state: 'visible', timeout: 15000 }).catch(async e => { await page.screenshot({ path: path.join(D, 'fail.png') }); throw e; });
      await loc.evaluate(el => el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
      await sleep(250);
      const r = await loc.evaluate(el => { const b = el.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; });
      const fr = await page.evaluate(id => { const b = document.querySelector(`iframe[name="${id}"]`).getBoundingClientRect(); return { x: b.x, y: b.y, s: b.width / document.querySelector(`iframe[name="${id}"]`).offsetWidth }; }, id);
      await page.evaluate(([x, y]) => stage.tap(x, y), [fr.x + r.x * fr.s, fr.y + r.y * fr.s]);
      await sleep(wait);
      await loc.evaluate(el => { el.focus?.(); el.click(); });
      await sleep(after);
    },
    async type(loc, text, delay = 55, id = 'p1') { await this.tap(loc, { after: 200, id }); await loc.pressSequentially(text, { delay }); await sleep(300); },
    async scroll(y, id = 'p1', ms = 900) { await page.frame({ name: id }).evaluate(y => window.scrollTo({ top: y, behavior: 'smooth' }), y); await sleep(ms); },
    async scrollBy(y, id = 'p1', ms = 900) { await page.frame({ name: id }).evaluate(y => window.scrollBy({ top: y, behavior: 'smooth' }), y); await sleep(ms); },
    async end() {
      await sleep(200);
      if (recording) await cdp.send('Page.stopScreencast');
      const tEnd = Date.now() / 1000;
      await b.close();
      // lista de quadros com duração para o ffmpeg (concat)
      let s = '';
      for (let i = 0; i < frames.length; i++) {
        const d = ((frames[i + 1]?.t ?? tEnd) - frames[i].t);
        s += `file '${frames[i].file}'\nduration ${Math.max(d, 0.001).toFixed(4)}\n`;
      }
      if (frames.length) s += `file '${frames[frames.length - 1].file}'\n`;
      fs.writeFileSync(path.join(D, 'frames', name + '.txt'), s);
      console.log(name, 'tEnd-last', (tEnd - (frames.at(-1)?.t||0)).toFixed(2), frames.length, 'quadros', frames.length ? (frames.at(-1).t - frames[0].t).toFixed(1) + 's' : '');
    },
  };
  return S;
}
module.exports = { scene, sleep, BASE };
