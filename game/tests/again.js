// 쓰러진 뒤 클릭하면 그 웨이브의 처음부터 다시 시작. 보스가 흉폭해진 뒤에는 흉폭화부터
import { kit } from './_kit.js';
export default function (G) {
  const { S, Story, WAVES, check } = G, { mouse, run } = kit(G);
  S.on = true; G.restart(0);
  WAVES.forEach((w, i) => {
    G.restart(0); G.startWave(i); run(w.boss ? 5 : 1.2); check(`웨이브 ${i + 1}의 적이 나옴`, S.foes.length > 0); S.inv = S.dash = 0; S.weapon = 1; S.hp = 1; G.takeHit(0, 999, 0); run(1); check(`웨이브 ${i + 1}에서 쓰러짐`, !!S.dead);
    mouse(0, true); mouse(0, false); check(`웨이브 ${i + 1}에서 다시 시작`, !S.dead && S.wave === i && S.hp === 100 && S.weapon === 2 && !S.foes.length && !S.bossUp && !Story.at, [S.dead, S.wave, S.hp, S.foes.length]);
    check(`웨이브 ${i + 1}의 적을 모두 되돌림`, Object.entries(WAVES[i].spawn).every(([k, v]) => S.left[k] === v)); run(w.boss ? 5 : 1.2); check(`웨이브 ${i + 1}이 다시 이어짐`, S.foes.length > 0 && S.wave === i);
  });
  const boss = () => S.foes.find(e => e.kind === 'boss'), fall = () => { S.inv = S.dash = 0; S.weapon = 1; S.hp = 1; G.takeHit(0, 999, 0); run(1); mouse(0, true); mouse(0, false); }, last = WAVES.length - 1;
  G.restart(last); run(5); G.hitFoe(boss(), 25, 0, 0, 'cut'); check('흉폭화', boss().state === 'molt'); run(3, () => { S.inv = 9; });
  for (const n of [1, 2]) { check(`${n}번째 흉폭한 보스와 싸움`, boss().phase === 2); fall(); check(`${n}번째 쓰러짐 뒤 흉폭화부터`, !S.dead && S.hp === 100 && S.weapon === 2 && S.wave === last && boss()?.state === 'molt' && !S.scene); run(3, () => { S.inv = 9; }); }
  G.restart(last); run(5); check('구간을 다시 고르면 등장부터', boss().phase === 1); fall(); check('흉폭화 앞에서 쓰러지면 보스전 처음부터', !S.bossUp && !S.foes.length); run(5); G.hitFoe(boss(), 25, 0, 0, 'cut'); run(0.1); G.restart(0); run(1.2); fall(); check('다른 웨이브로 가면 지워짐', S.wave === 0 && !S.foes.length);
}
