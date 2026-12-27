// 날개(wing 단계): 깃이 차례로 펴지고, 힘을 모을 때와 벤 뒤에는 완전히 멈추고, 화면의 빠르기와 상관없이 같은 길이인지
import { settle, unfold } from '../src/art/feather.js';
import { BOOST, REST } from '../src/art/hero-poses.js';
import { blind, kit } from './_kit.js';
export default function (G) { blind(G); /* 화면은 보지 않음 */
  const { S, STAGES, Hero, step, draw, dash, check, takeHit } = G, { calm, key } = kit(G), x = Hero.art.getContext('2d'), F = 1 / 144;
  const grab = () => new Uint32Array(x.getImageData(0, 0, Hero.N, Hero.N).data.buffer), far = (a, b) => { let n = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) n++; return n; };
  const go = (t, f) => { for (let i = 0; i < Math.round(t / F); i++) { f && f(i * F); S.inv = 9; step(F); draw(); } }, alone = o => { calm({ hold: true, foes: [], ...o }); S.fireA = S.parryA = S.shoveA = S.healA = -9; S.hp = 100; S.mx = S.x - S.cx + 150; S.my = S.y * 0.6 - S.cy - 60; go(0.6); };
  /* t초 뒤부터 many 장 동안 한 장에 바뀐 점의 가장 큰 수 */
  const stir = (t, many = 40) => { go(t); let pre = grab(), most = 0; for (let i = 0; i < many; i++) { go(F); const now = grab(); most = Math.max(most, far(pre, now)); pre = now; } return most; };

  /* 식만 따로: 멈춰 있다가 부스트로 달리며 90도 돌고 멈춤 */
  Hero.feather.on = true; const flat = { ...REST, wing: 0, bank: 0, aim: 0 }, out = { ...BOOST, wing: 0.8, bank: 0, aim: 0 };
  const film = pace => { const me = { t: 50, dash: 0, boost: false, rmb: false, fireA: -9, moving: true }, got = []; settle(me, { ...flat, yaw: 0 }); for (let i = 0, t = 0; t < 1.6;) { const dt = pace(i++); t += dt; me.t += dt; me.boost = t < 0.8; got.push([t, unfold(me, { ...(t < 0.8 ? out : flat), yaw: 90 * Math.max(0, Math.min(1, (t - 0.4) / 0.1)) }, '')]); } return got; };
  const at = (got, t) => got.reduce((a, b) => Math.abs(b[0] - t) < Math.abs(a[0] - t) ? b : a)[1], say = (r, k) => r.slice(0, 3).map(v => v[k].toFixed(2)).join(), base = film(() => 1 / 600);
  { let r = at(base, 0.05); check('바깥 깃부터 펴짐', r[0][0] > r[1][0] + 0.1 && r[1][0] > r[2][0] + 0.1, say(r, 0)); r = at(base, 0.92); check('안쪽 깃부터 접힘', r[2][0] < r[0][0] - 0.2, say(r, 0)); r = at(base, 0.56); check('안쪽 깃이 가장 늦게 돎', Math.abs(r[2][1]) > Math.abs(r[0][1]) + 5, say(r, 1)); }
  /* 다 펴지는 때, 다 접히는 때, 다 도는 때 */
  const times = got => [got.find(v => v[1][2][0] > 0.79)[0], got.find(v => v[0] > 0.8 && v[1].every(q => q[0] === 0))[0], got.find(v => v[0] > 0.6 && v[1].every(q => q[1] === 0))[0]], want = times(base);
  for (const hz of [30, 60, 144, 165]) { const w = times(film(() => 1 / hz)), off = w.map((v, i) => v - want[i]); check(`${hz}번에서 같은 길이`, off.every(v => Math.abs(v) < 1.6 / hz + 0.005), off.map(v => v.toFixed(3)).join()); G.note(`${hz}번: 펴짐 ${w[0].toFixed(3)}, 접힘 ${w[1].toFixed(3)}, 돎 ${w[2].toFixed(3)}`); }
  check('들쭉날쭉한 화면에서도 값이 커지지 않음', film(i => i % 9 === 4 ? 0 : i % 9 === 7 ? 0.15 : 0.033).every(v => v[1].every(q => Math.abs(q[0]) < 1.4 && Math.abs(q[1]) <= 62)));

  /* 게임에서: 멈춰야 할 때 점 하나도 바뀌지 않음 */
  const still = (what, n) => check(what, n === 0, n);
  for (const k in STAGES) STAGES[k] = !['light', 'strike', 'sharp', 'life', 'dash'].includes(k); /* 구름이 지나면 몸의 밝기가 바뀌고, life 는 서서 숨을 쉬고, strike 는 3타 뒤의 자세가 다르고, dash 는 대시하는 자세가 다름. sharp 는 기사의 그림과 상관없이 느리기만 함 */
  alone({ weapon: 1 }); S.rmb = true; still('조준을 마치면 완전히 멈춤', stir(1.3)); S.rmb = false;
  alone({ weapon: 2 }); S.rmb = true; still('막는 동안 완전히 멈춤', stir(0.45)); S.rmb = false;
  alone({ weapon: 2 }); S.combo = 2; S.comboT = 0.4; S.lmb = 0.1; go(F); check('3타가 나감', S.swing && S.swing.i === 2); still('3타의 후딜 끝에서 완전히 멈춤', stir(0.96, 8));
  alone({ weapon: 2 }); key('KeyD'); key('Space'); go(0.5); S.keys.clear(); still('부스트가 끝나고 서면 완전히 멈춤', stir(2.8) /* 카메라(chase)가 돌아오는 동안에는 커서 쪽으로 몸이 조금 돎 */);
  alone({ weapon: 1 }); S.inv = 0; takeHit(2, 9, 9); still('맞은 뒤 서면 완전히 멈춤', stir(1.6));

  /* 켜고 끄면 곧바로 */
  alone({ weapon: 1 }); S.dx = 0; S.dy = -1; dash(); go(0.06); draw(); const on = grab(); STAGES.wing = false; draw(); const off = grab(); check('대시 중에 끄면 그림이 달라짐', far(on, off) > 60, far(on, off)); check('끄면 셈이 없음', unfold(S, Hero.A.cur, '') === null); STAGES.wing = true; draw(); check('다시 켜면 되돌아옴', far(grab(), on) === 0, far(grab(), on));
  S.hold = false; S.keys.clear();
}
