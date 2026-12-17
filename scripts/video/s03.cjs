const { scene, sleep } = require('./lib.cjs'); const { DONE } = require('./common.cjs');
(async () => {
  const S = await scene('s03', { who: 'membro', local: DONE });
  const f = await S.phone('/app');
  await S.chip('Programação da igreja');
  await S.start(); await S.cover(false); await sleep(600);
  await S.tap(f.getByRole('link', { name: /Programação da Igreja/ }), { after: 1500 });
  await S.cap('Na programação tem o calendário do mês inteiro…', 2500);
  await S.cap('…cultos, festividades e eventos dos departamentos.', 1500);
  await S.tap(f.getByRole('button', { name: /26 de dezembro/ }), { after: 900 });
  await S.cap('Tocou no dia, viu tudo o que vai ter.', 600);
  await S.scrollBy(560, 'p1', 2600);
  await S.scrollBy(400, 'p1', 2200);
  await S.cap(''); await S.cover(true); await sleep(700);
  await S.end();
})();
