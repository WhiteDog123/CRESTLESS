// 기사의 생기(life 단계): 서 있을 때만 움직이고, 싸우는 자세는 그대로이고, 화면의 빠르기와 상관없이 같은 때 같은 모습이고, 발이 미끄러지지 않는지
import { alive, forget, stops, watch } from '../src/art/life.js';
import { REST, STAND } from '../src/art/hero-poses.js';
import { feetOf } from '../src/art/hero-model.js';
import { blind, kit } from './_kit.js';
export default function (G) { blind(G); /* 화면은 보지 않음 */
  const { S, STAGES, Hero, step, draw, dash, check, note, takeHit } = G, { calm, key } = kit(G), x = Hero.art.getContext('2d'), F = 1 / 60, real = Math.random;
  const grab = () => new Uint32Array(x.getImageData(0, 0, Hero.N, Hero.N).data.buffer), far = (a, b) => { let n = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) n++; return n; };
  const aim = () => { S.mx = S.x - S.cx + 150; S.my = S.y * 0.6 - S.cy + 40; }, go = (t, f, dt = F) => { for (let i = 0; i < Math.round(t / dt); i++) { aim(); S.inv = 9; f && f(i * dt); step(dt); draw(); } };
  const alone = o => { Math.random = () => 0.4; calm({ hold: true, foes: [], ...o }); S.fireA = S.parryA = S.shoveA = S.healA = -9; S.hp = 100; aim(); go(0.3); };
  /* 구름이 지나면 몸의 밝기가 바뀌므로 빛은 끄고 봄. 장갑의 결은 맨 아래에서 따로 */
  for (const k in STAGES) STAGES[k] = ['saber', 'shot', 'parry', 'hit', 'late', 'wing', 'strike', 'life'].includes(k); /* 기사의 모습에 드는 것만 켜서 빠르게 */

  /* 자세만 따로: 멈춘 뒤 9.5초를 여러 빠르기로 */
  Hero.life.on = true; const flat = P => ['pel', 'tor', 'head', 'gun', 'jet'].flatMap(k => P[k]).concat(...['R', 'L'].map(k => Object.values(P[k]).flat()), P.wing);
  const film = (hz, saber) => { forget(); const me = { t: 50, x: 0, y: 0, face: 0, moving: true, boost: true }, got = []; watch(me, false); me.moving = me.boost = false; me.t = 50.01; watch(me, true); for (let n = 1; n < 9.5 * hz; n++) { me.t = 50.01 + n / hz; watch(me, true); if (n % (hz / 5) === 0) got.push(flat(alive(saber ? REST : STAND, saber) || (saber ? REST : STAND))); } return got; };
  for (const saber of [true, false]) { const base = film(600, saber); for (const hz of [30, 60, 145, 165]) { const off = Math.max(...film(hz, saber).flatMap((v, i) => v.map((q, j) => Math.abs(q - base[i][j])))); check(`${hz}번에서 같은 때 같은 자세 (${saber ? '사벨' : '라이플'})`, off < 1e-6, off); } }
  forget(); check('기록이 없으면 원래 자세', alive(REST, true) === null);

  /* 게임에서: 서 있으면 움직이고, 그동안 두 발은 제자리 */
  for (const weapon of [1, 2]) { alone({ weapon }); let most = 0, pre = null, skip = 0; const P0 = feetOf(weapon === 2 ? REST : STAND); go(5, () => { const now = grab(); if (pre) skip = Math.max(skip, far(pre, now)); pre = now; const f = feetOf(Hero.A.cur); most = Math.max(most, Math.hypot(f[0] - Hero.A.slip[0] - P0[0], f[1] - Hero.A.slip[1] - P0[1])); }); check('두 발이 제자리 ' + weapon, most < 1e-6, most); note(`무기 ${weapon}: 한 장에 바뀐 점 가장 많을 때 ${skip}`); const a = grab(); go(1.1); check('서 있으면 숨을 쉼 ' + weapon, far(a, grab()) > 60, far(a, grab())); }

  /* 고쳐 쥐는 도중에도 곧바로 싸움으로 */
  alone({ weapon: 2 }); go(3.4); check('무기를 고쳐 쥠', Hero.A.cur.wing > 0.05 || Hero.A.cur.blade > 0.05, Hero.A.cur.blade); S.combo = 0; S.lmb = 0.1; go(2 * F); check('고쳐 쥐다가도 바로 벰', Hero.A.k === 's0' && !!S.swing, Hero.A.k); go(0.6);
  alone({ weapon: 1 }); go(3.4); S.inv = 0; for (const f of [() => { S.inv = 0; takeHit(2, 9, 9); }]) f(); draw(); check('고쳐 쥐다가 맞으면 맞은 자세', Hero.A.k === 'hurt', Hero.A.k);
  S.dead = 0; S.hurt = 0;

  /* 보스의 등장과 최후: 숨만 쉬고 새 몸짓은 시작하지 않음. 하던 몸짓은 마침 */
  { const see = (scene, from) => { forget(); const m = { t: 50, x: 0, y: 0, face: 0 }; watch(m, true); let most = 0; for (let i = 1; i < 9 * 60; i++) { m.t = 50 + i / 60; if (scene && i / 60 >= from) m.spear = {}; watch(m, true); const P = alive(REST, true); if (P && i / 60 > from + 1.8) most = Math.max(most, P.blade, Math.abs(P.head[2]) / 40); } return most; }; check('평소에는 둘러봄', see(false, 0) > 0.5); check('장면 동안 몸짓이 없음', see(true, 0) === 0, see(true, 0)); check('하던 몸짓만 마침', see(true, 3.6) === 0, see(true, 3.6)); let jump = 0, pre = null; forget(); const m = { t: 50, x: 0, y: 0, face: 0 }; watch(m, true); for (let i = 1; i < 600; i++) { m.t = 50 + i / 120; if (i === 440) m.spear = {}; watch(m, true); const P = alive(REST, true); if (pre) jump = Math.max(jump, Math.abs(P.R.fa[0] - pre.R.fa[0])); pre = P; } check('하던 중에 장면이 시작돼도 튀지 않음', jump < 6, jump); forget(); }

  /* 김: 걷거나 달리다 멈출 때만, 부스트 뒤에는 더 많이 */
  alone({ weapon: 1 }); stops.length = 0; S.rmb = true; go(0.8); S.rmb = false; go(0.6); S.lmb = 0.1; go(1.2); check('쏘거나 조준을 풀 때는 김이 없음', stops.length === 0, stops.length);
  key('KeyD'); go(0.5); S.keys.clear(); go(0.6); check('걷다 멈추면 한 번', stops.length === 1 && !stops[0].hard, JSON.stringify(stops.map(o => o.hard)));
  key('KeyD'); key('Space'); go(0.6); S.keys.clear(); go(1.5); check('부스트가 끝나면 크게 한 번', stops.length === 2 && stops[1].hard, JSON.stringify(stops.map(o => o.hard)));
  const list = []; G.LAYERS.depth.effects(list); G.restart(0); check('다시 시작하면 남지 않음', stops.length === 0);

  /* 장갑의 결: 빛 위에서만. 켜고 끄면 곧바로 */
  STAGES.light = true; alone({ weapon: 2 }); key('KeyD'); go(0.5); for (let i = 0; i < 60; i++) draw(); /* 그늘에 드나든 밝기가 자리를 잡게 */ const on = grab(); STAGES.life = false; draw(); const off = grab(); let edge = 0; for (let i = 0; i < on.length; i++) if (on[i] >>> 24 !== off[i] >>> 24) edge++; check('달리는 중에도 장갑의 결이 보임', far(on, off) > 300, far(on, off)); check('윤곽은 그대로', edge === 0, edge); STAGES.life = true; draw(); check('다시 켜면 되돌아옴', far(grab(), on) === 0, far(grab(), on));
  S.keys.clear(); S.hold = false; Math.random = real;
}
