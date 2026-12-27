// 웨이브 1부터 보스까지 이어지고, 보스를 이기면 처음으로 돌아가는지
import { kit } from './_kit.js';
export default function (G) {
  const { S, WAVES, check, note } = G, { run } = kit(G), F = 1 / 60;
  check('마지막 웨이브가 보스', WAVES.length === 5 && WAVES[4].boss === true, WAVES.length);
  G.restart(0); const seen = [], came = {};
  for (let i = 0; i < 60 * 400 && seen.join() !== '0,1,2,3,4,0'; i++) {
    if (seen.at(-1) !== S.wave) seen.push(S.wave);
    S.inv = 9; S.hp = Math.min(S.hp, 60); S.stop = 0; G.step(F);
    for (const e of [...S.foes]) {
      if (!e.seen) { e.seen = 1; const k = S.wave + ' ' + e.kind; came[k] = (came[k] || 0) + 1; }
      if (S.scene || e.drop > 0 || ['molt', 'die', 'enter'].includes(e.state)) continue;
      if (i % 20 === 0) G.hitFoe(e, 1, 0, 0, 'cut');
    }
  }
  check('순서 1 → 2 → 3 → 4 → 보스 → 1', seen.join() === '0,1,2,3,4,0', seen.map(i => i + 1).join(' '));
  WAVES.forEach((w, i) => { for (const k in w.spawn) check(`${i + 1}번째 웨이브의 ${k} 수`, (came[`${i} ${k}`] || 0) === w.spawn[k], came[`${i} ${k}`]); });
  check('보스는 혼자 한 대', came['4 boss'] === 1 && Object.keys(came).filter(k => k[0] === '4').length === 1, JSON.stringify(came));
  G.restart(3); S.foes = []; S.left = {}; S.hp = 50; run(2.1); check('보스 웨이브로 갈 때 체력 20 회복', S.wave === 4 && S.hp === 70, S.hp);
  G.restart(0); check('다시 시작은 고른 웨이브부터', S.wave === 0 && S.hp === 100);
  note(JSON.stringify(came));
}
