const { scene, sleep } = require('./lib.cjs'); const { DONE } = require('./common.cjs');
(async () => {
  const S = await scene('s09a', { who: 'midia', local: { ...DONE, 'acessos-vistos-v1': '["/app/louvores","/app/midia"]' } });
  const f = await S.phone('/app/midia');
  await S.chip('Para a mídia');
  await S.start(); await S.cover(false); await sleep(600);
  await S.cap('A mídia recebe tudo organizado, sem perder pedido no WhatsApp.', 2500);
  await S.cap('E passa cada pedido pelas etapas: produção, aprovação e entrega.', 600);
  await S.tap(f.getByRole('button', { name: 'Iniciar produção' }).first(), { after: 1800 });
  await S.cap('O líder é avisado a cada passo.', 600);
  await S.tap(f.getByRole('tab', { name: /Em Produção/i }).or(f.getByRole('button', { name: /Em Produção/i })).first(), { after: 2600 });
  await S.cap(''); await S.cover(true); await sleep(700);
  await S.end();
})();
