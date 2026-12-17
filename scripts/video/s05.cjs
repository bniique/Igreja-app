const { scene, sleep } = require('./lib.cjs');
(async () => {
  const S = await scene('s05');
  const f = await S.phone('/__lock');
  await S.chip('Notificações');
  await S.start(); await S.cover(false); await sleep(800);
  await S.cap('Com as notificações ativadas, você fica sabendo de tudo na hora…', 1500);
  await f.evaluate(() => notif('Nova festividade no mural', '51º Aniversário UMADEB · sábado, 2 de janeiro às 18h30'));
  await sleep(2600);
  await S.cap('…lembrete na véspera…', 600);
  await f.evaluate(() => notif('Amanhã tem festividade da UNADIKIDS!', '54º Aniversário UNADIKIDS · às 15h. Contamos com você!'));
  await sleep(2600);
  await S.cap('…e a resposta quando você fala com a secretaria.', 600);
  await f.evaluate(() => notif('A Secretaria respondeu', 'Batismo: Paz do Senhor, Maria! As inscrições são aqui na secretaria até o dia 30.'));
  await sleep(3200);
  await S.cap('Mesmo com o app fechado.', 2400);
  await S.cap(''); await S.cover(true); await sleep(700);
  await S.end();
})();
