const { chromium, devices } = require('playwright');
const B = 'http://localhost:3123';
const DONE = { 'boas-vindas-v1': '1', 'notificacoes-agora-nao': '1', 'acessos-vistos-v1': '["/app/pulpito","/app/louvores","/app/briefing","/app/agendar-midia","/app/recepcao","/app/midia","/app/convertidos"]' };
(async () => {
  const b = await chromium.launch({ args: ['--lang=pt-BR'] });
  async function as(who) {
    const ctx = await b.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 3, viewport: { width: 390, height: 844 }, locale: 'pt-BR', timezoneId: 'America/Sao_Paulo' });
    await ctx.addInitScript(d => { try { Object.defineProperty(navigator, 'standalone', { get: () => true }); } catch {} for (const [k, v] of Object.entries(d)) localStorage.setItem(k, v); }, DONE);
    await ctx.route('https://igreja-app-seven-pi.vercel.app/exemplos/**', r => r.fulfill({ path: '/home/user/igreja-app/public/exemplos/' + r.request().url().split('/').pop() }));
    const p = await ctx.newPage();
    await p.goto(B + '/login'); await p.fill('#email', who + '@teste.local'); await p.fill('input[name=password]', 'teste1234');
    await Promise.all([p.waitForURL(u => !u.pathname.startsWith('/login')), p.click('button[type=submit]')]);
    return p;
  }
  const go = async (p, u) => { await p.goto(B + u); await p.waitForLoadState('networkidle'); await p.waitForTimeout(800); };
  let p = await as('membro');
  await go(p, '/app'); await p.screenshot({ path: 'img/home.png' });
  await go(p, '/app/cultos'); await p.screenshot({ path: 'img/calendario.png' });
  await go(p, '/app/mural'); await p.getByRole('tab', { name: /Festividades/ }).click(); await p.waitForTimeout(800); await p.screenshot({ path: 'img/mural.png' });
  p = await as('recepcao');
  await go(p, '/app/recepcao'); await p.fill('#names', 'Família Silva'); await p.getByRole('button', { name: 'Tem congregação' }).click(); await p.getByLabel('Nome da congregação').fill('AD Brás'); await p.getByRole('button', { name: 'Veio sozinho(a)' }).click(); await p.waitForTimeout(400); await p.screenshot({ path: 'img/recepcao.png' });
  await go(p, '/app/pulpito'); await p.getByText('Visitantes de hoje').first().evaluate(el => el.scrollIntoView({ block: 'start' })); await p.evaluate(() => scrollBy(0, -20)); await p.waitForTimeout(500); await p.screenshot({ path: 'img/pulpito.png' });
  p = await as('midia');
  await go(p, '/app/midia'); await p.screenshot({ path: 'img/midia.png' });
  p = await as('membro');
  await go(p, '/app/biblia'); await p.getByRole('button', { name: 'João', exact: true }).click(); await p.getByRole('button', { name: '3', exact: true }).click(); await p.getByRole('button', { name: '16', exact: true }).click(); await p.waitForTimeout(400); await p.screenshot({ path: 'img/biblia.png' });
  await b.close();
})();
