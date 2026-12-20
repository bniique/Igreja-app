// Fotos reais das telas para o vídeo de 1 minuto (rode com o app local em :3123; saída em ./img).
// Antes: apague a "Família Silva" de hoje (ela é cadastrada aqui) e deixe o João Pereira com a data de hoje.
const { chromium, devices } = require('playwright');
const B = 'http://localhost:3123';
const DONE = { 'boas-vindas-v1': '1', 'notificacoes-agora-nao': '1', 'acessos-vistos-v1': '["/app/pulpito","/app/louvores","/app/briefing","/app/recepcao","/app/midia","/app/convertidos","/projecao/controle"]' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch({ args: ['--lang=pt-BR'], env: { ...process.env, LANG: 'pt_BR.UTF-8', LANGUAGE: 'pt_BR' } });
  async function as(who, vp = { width: 390, height: 844 }, dsf = 3) {
    const ctx = await b.newContext({ ...devices['iPhone 13'], deviceScaleFactor: dsf, viewport: vp, locale: 'pt-BR', timezoneId: 'America/Sao_Paulo' });
    await ctx.addInitScript((d) => { try { Object.defineProperty(navigator, 'standalone', { get: () => true }); } catch {} for (const [k, v] of Object.entries(d)) localStorage.setItem(k, v); }, DONE);
    await ctx.route('https://igreja-app-seven-pi.vercel.app/exemplos/**', (r) => r.fulfill({ path: '/home/user/igreja-app/public/exemplos/' + r.request().url().split('/').pop() }));
    const p = await ctx.newPage();
    await p.goto(B + '/login'); await p.fill('#email', who + '@teste.local'); await p.fill('input[name=password]', 'teste1234');
    await Promise.all([p.waitForURL((u) => !u.pathname.startsWith('/login')), p.click('button[type=submit]')]);
    return p;
  }
  const go = async (p, u) => { await p.goto(B + u); await p.waitForLoadState('networkidle'); await sleep(800); };
  const shot = (p, name, full = false) => p.screenshot({ path: `img/${name}.png`, fullPage: full });

  // Membro
  let p = await as('membro');
  await go(p, '/app'); await shot(p, 'home'); await shot(p, 'home_full', true);
  await go(p, '/app/mural'); await p.getByRole('tab', { name: /Festividades/ }).click(); await sleep(900); await shot(p, 'mural_full', true);
  await go(p, '/app/cultos'); await shot(p, 'cal');
  await p.getByRole('button', { name: /26 de dezembro/ }).click(); await sleep(700); await shot(p, 'cal_dia_full', true);
  await go(p, '/app/biblia'); await shot(p, 'biblia0');
  await p.getByRole('button', { name: 'João', exact: true }).click(); await sleep(300);
  await p.getByRole('button', { name: '3', exact: true }).click(); await sleep(300);
  await p.getByRole('button', { name: '16', exact: true }).click(); await sleep(500); await shot(p, 'biblia');
  await go(p, '/app/harpa'); await p.locator('#hino').fill('15'); await sleep(500); await shot(p, 'harpa');
  await go(p, '/app/secretaria'); await shot(p, 'secretaria');

  // Recepção → púlpito (a mesma pessoa vê os dois)
  p = await as('recepcao');
  await go(p, '/app/pulpito'); await p.evaluate(() => { document.body.style.paddingBottom = '900px'; }); await p.getByText('Visitantes de hoje').first().evaluate((el) => el.scrollIntoView({ block: 'start' })); await p.evaluate(() => scrollBy(0, -330)); await sleep(500); await shot(p, 'pulpito0');
  await go(p, '/app/recepcao'); await shot(p, 'rec0');
  const name = 'Família Silva';
  for (const n of [3, 7, 13]) { await p.locator('#names').fill(name.slice(0, n)); await sleep(150); await shot(p, `rec_t${n}`); }
  await p.getByRole('button', { name: 'Tem congregação' }).click(); await p.getByLabel('Nome da congregação').fill('AD Brás');
  await p.getByRole('button', { name: 'Veio sozinho(a)' }).click(); await sleep(400); await shot(p, 'rec1');
  await p.getByRole('button', { name: /Cadastrar visitante/ }).click(); await sleep(1500); await shot(p, 'rec2');
  await go(p, '/app/pulpito'); await p.evaluate(() => { document.body.style.paddingBottom = '900px'; }); await p.getByText('Visitantes de hoje').first().evaluate((el) => el.scrollIntoView({ block: 'start' })); await p.evaluate(() => scrollBy(0, -330)); await sleep(500); await shot(p, 'pulpito1');

  // Líder
  p = await as('lider');
  await go(p, '/app'); await shot(p, 'home_lider');
  await go(p, '/app/briefing'); await shot(p, 'briefing');
  await go(p, '/app/louvores'); await shot(p, 'louvores');

  // Mídia
  p = await as('midia');
  await go(p, '/app/midia'); await shot(p, 'midia');

  // Projeção: controle + telão na mesma sessão
  p = await as('projecao', { width: 1280, height: 800 }, 1.5);
  const ctx = p.context();
  await go(p, '/projecao/controle');
  const tela = await ctx.newPage(); await tela.setViewportSize({ width: 1280, height: 720 });
  await tela.goto(B + '/projecao/tela'); await sleep(1500);
  await p.getByRole('button', { name: /Gratidão/ }).first().click(); await sleep(800);
  const slides = p.locator('section').nth(1).locator('.grid button');
  await slides.nth(1).click(); await sleep(1500); await tela.screenshot({ path: 'img/tv_louvor.png' });
  await p.getByRole('button', { name: 'Exibir boas-vindas' }).click(); await sleep(800);
  await slides.nth(0).click(); await sleep(1500); await tela.screenshot({ path: 'img/tv_boasvindas.png' });
  await b.close();
})();
