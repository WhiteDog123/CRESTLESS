// _first 와 같은 비교를 사격, 사벨, 패링, 격파, 보스의 최후를 도는 장면에서. before 는 처음 네 단계까지 끈 것으로 e6c65f3 의 그림
import { effects } from './_effects.js';
const WAS = { first: '7fadda8b', before: 'd209e32f' };
export default function (G) {
  G.S.weapon = 1; for (let i = 0; i < 200; i++) { G.S.t += 1 / 60; G.Hero.render(G.S, false, 0.2); } /* 처음 무기가 라이플이던 때의 값과 견줌 */
  const T = G.STAGES, e = effects(G), set = f => { for (const k in T) T[k] = f(k); };
  set(k => ['light', 'boost', 'step', 'skid'].includes(k)); e.hash(); const first = e.hash(); /* 켜진 채 열린 게임에서 막 끈 첫 장은 벽을 다시 칠하는 차례가 달라, 한 번 돌고 나서 견줌 */ set(() => false); const before = e.hash();
  G.check('처음 네 단계만', first === WAS.first, first); G.check('모두 끔', before === WAS.before, before);
}
