const { scene, sleep } = require('./lib.cjs'); const { DONE } = require('./common.cjs');
(async () => {
  const S = await scene('s06', { who: 'membro', local: DONE });
  const f = await S.phone('/app/secretaria');
  await S.chip('Fale com a Secretaria');
  await S.start(); await S.cover(false); await sleep(600);
  await S.cap('Precisa falar com a secretaria? Manda por aqui.', 1000);
  const nova = f.getByRole('button', { name: /Nova mensagem/ });
  if (await nova.count()) await S.tap(nova, { after: 700 });
  await S.tap(f.getByRole('button', { name: 'Apresentação de criança' }), { after: 500 });
  await S.type(f.locator('#sc-msg'), 'Gostaria de apresentar meu filho no culto de domingo.', 35);
  await S.tap(f.getByRole('button', { name: /Enviar para a secretaria/ }), { after: 1800 });
  await S.cap('A resposta chega no app, com notificação.', 600);
  await S.scrollBy(500, 'p1', 2000);
  await S.scrollBy(500, 'p1', 2400);
  await S.cap(''); await S.cover(true); await sleep(700);
  await S.end();
})();
