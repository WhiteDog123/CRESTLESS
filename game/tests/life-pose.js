// 기사의 생기(life 단계): 싸우는 자세는 켜나 끄나 점 하나까지 같은지. 나머지는 life.js
import { blind, kit } from './_kit.js';
export default function (G) { blind(G); /* 화면은 보지 않음 */
  const { S, STAGES, Hero, step, draw, dash, check } = G, { calm, key } = kit(G), x = Hero.art.getContext('2d'), F = 1 / 60, real = Math.random;
  const grab = () => new Uint32Array(x.getImageData(0, 0, Hero.N, Hero.N).data.buffer), far = (a, b) => { let n = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) n++; return n; };
  const aim = () => { S.mx = S.x - S.cx + 150; S.my = S.y * 0.6 - S.cy + 40; }, go = (t, f, dt = F) => { for (let i = 0; i < Math.round(t / dt); i++) { aim(); S.inv = 9; f && f(i * dt); step(dt); draw(); } };
  const alone = o => { Math.random = () => 0.4; calm({ hold: true, foes: [], ...o }); S.fireA = S.parryA = S.shoveA = S.healA = -9; S.hp = 100; aim(); go(0.3); };
  /* 구름이 지나면 몸의 밝기가 바뀌므로 빛은 끄고 봄. 장갑의 결은 맨 아래에서 따로 */
  for (const k in STAGES) STAGES[k] = ['saber', 'shot', 'parry', 'hit', 'late', 'wing', 'strike', 'life'].includes(k); /* 기사의 모습에 드는 것만 켜서 빠르게 */

  /* 싸우는 자세는 켜나 끄나 같음: 자세가 이어지는 0.2초가 지난 뒤 점 하나까지. 걷기, 부스트, 조준, 막기, 3타, 맞음 */
  const same = (what, o, act, t) => { const see = on => { STAGES.life = on; STAGES.wing = false; /* 깃은 숨 쉬던 몸의 비틂을 조금 늦게 따라가므로 빼고 봄 */ Object.assign(S, { t: 200, run: 0, face: 0, way: 0 }); Hero.A.k = ''; Hero.A.from = Hero.A.cur = null; alone(o); go(0.6); act(); go(t); const v = grab(); S.keys.clear(); S.rmb = false; go(0.3); STAGES.life = STAGES.wing = true; return v; }; see(true); const n = far(see(true), see(false)); /* 첫 번은 앞 장면의 자취를 지우는 몫 */ check(what + '의 자세는 그대로', n === 0, n); };
  same('걷기', { weapon: 1 }, () => key('KeyD'), 0.5); same('부스트', { weapon: 2 }, () => { key('KeyD'); key('Space'); }, 0.9); same('조준', { weapon: 1 }, () => { S.rmb = true; }, 1.4); same('막기', { weapon: 2 }, () => { S.rmb = true; }, 0.9);
  same('베기', { weapon: 2 }, () => { S.combo = 2; S.comboT = 0.4; S.lmb = 0.1; }, 0.6); same('사격', { weapon: 1 }, () => { S.lmb = 0.1; }, 0.2);
  same('대시', { weapon: 1 }, () => { S.dx = 1; S.dy = 0; dash(); }, 0.1);
  S.keys.clear(); S.hold = false; Math.random = real;
}
