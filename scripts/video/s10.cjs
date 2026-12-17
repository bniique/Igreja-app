const { scene, sleep } = require('./lib.cjs'); const { DONE } = require('./common.cjs');
(async () => {
  const S = await scene('s10', { who: 'pastor', local: { ...DONE, 'acessos-vistos-v1': '["/app/pulpito","/app/louvores","/app/midia","/app/convertidos"]' } });
  const f = await S.phone('/app');
  await S.chip('Acesso do pastor');
  await S.start(); await S.cover(false); await sleep(600);
  await S.cap('E o pastor acompanha tudo: pedidos, louvores, visitantes e novos convertidos.', 2600);
  await S.scrollBy(600, 'p1', 2600);
  await S.scrollBy(600, 'p1', 2400);
  await S.scroll(0, 'p1', 1200);
  await S.cap('Tudo isso num app só, feito para a nossa igreja.', 3000);
  await S.cap('');
  await S.title(`<img src="/__v/brasao.png"><div class="t">AD BELÉM 06</div><div class="s">JARDIM MONTE ALEGRE</div><div class="g"></div><div class="x">Em breve, mais novidades, como a área da Escola Bíblica Dominical.</div>`);
  await sleep(4500);
  await S.end();
})();
