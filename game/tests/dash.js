// 대시(dash 단계): 다른 동작으로 풀리는 때가 곧바로인지, 화면의 빠르기와 상관없이 같은 자리에 장면이 남는지, 켜고 꺼도 규칙과 난수가 같은지
import { dash } from '../src/art/dash.js';
import { load } from '../src/fx/ground.js';
import { blind, kit } from './_kit.js';
export default function (G) {
  const { S, STAGES, Hero, LAYERS, step, draw, check, note, takeHit } = G, { calm } = kit(G), x = Hero.art.getContext('2d'), real = Math.random; for (const k in STAGES) STAGES[k] = !['light', 'sharp', 'depth'].includes(k); Hero.life.slide = 0;
  const grab = () => new Uint32Array(x.getImageData(0, 0, Hero.N, Hero.N).data.buffer), far = (a, b) => { let n = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) n++; return n; }, aim = (d = 150) => { S.mx = S.x - S.cx + d; S.my = S.y * 0.6 - S.cy - 20; };
  const shotsOf = () => { const list = []; LAYERS.depth.effects(list); return list.length; };
  /* 같은 조작을 dash 를 켜고 끈 채 되풀이. act: 도착하고 0.02초 뒤에 하는 일 */
  const go = (...a) => blind(G, () => film(...a)), film = (act, on, hz = 120, o = {}) => {
    let seed = 1, rolls = 0; Math.random = () => { rolls++; seed = seed * 16807 % 2147483647; return (seed & 0xfffff) / 0x100000; };
    STAGES.dash = on; const F = 1 / hz; calm({ hold: true, foes: [], weapon: act === '베기' || act === '막기' ? 2 : 1, ...o }); S.t = 100; S.run = 0; S.way = 0; S.fireA = S.parryA = S.shoveA = S.healA = -9; Hero.A.k = ''; Hero.A.cur = null; for (let i = 0; i < 20; i++) { aim(); S.inv = 9; step(1 / 60); draw(); }
    if (o.hp) S.hp = o.hp; if (act === '맞고') { S.inv = 0; takeHit(3, 9, 9); for (let i = 0; i < hz && S.stop > 0; i++) step(F); for (let i = 0; i < 0.05 * hz; i++) step(F); }
    S.keys.add('KeyD'); if (act === '부스트') S.keys.add('Space'); S.dashCd = S.stun = 0; G.dash(); const x0 = S.x, pics = [], log = []; let end = -1, seen = 0;
    for (let i = 1; i <= 0.55 * hz; i++) { const t = end < 0 ? -1 : i * F - end; if (act !== '부스트') S.keys.clear(); aim(act === '뒤돌아보기' && t >= 0.02 ? -150 : 150);
      if (t >= 0.02) { if (act === '쏘기' || act === '베기') S.lmb = 0.1; if (act === '조준' || act === '막기') S.rmb = true; if (act === '걷기') S.keys.add('KeyD'); }
      step(F); draw(); if (end < 0 && !(S.dash > 0)) end = i * F; if (on) seen = Math.max(seen, shotsOf()); pics.push(grab()); log.push([S.x, S.y, S.vx, S.hp, S.fireA, S.ammo, S.stam, S.boost, S.swing && S.swing.t, S.stop, S.inv, rolls].join()); }
    S.rmb = false; S.keys.clear(); const run = dash.run; return { pics, log: log.join('|'), end, x0, run, seen, dirt: load('dash')[0] };
  };
  for (const [act, most] of [['쏘기', 0.022], ['베기', 0.022], ['막기', 0.022], ['조준', 0.022], ['걷기', 0.1], ['부스트', 0.1], ['가만히', 0.22], ['뒤돌아보기', 0.22]]) {
    const a = go(act, false), b = go(act, true); let last = 0, during = 0; a.pics.forEach((p, i) => { const n = far(p, b.pics[i]); if (n > 2) last = (i + 2) / 120 - a.end; if ((i + 1) / 120 < a.end) during = Math.max(during, n); });
    check(act + ': 규칙과 난수를 쓴 수가 같음', a.log === b.log); check(act + ': 원래 자세로 풀리는 때', last <= most + 0.009, last); check(act + ': 대시하는 동안의 모습이 다름', during > 500, during); note(`${act}: 도착하고 ${last.toFixed(3)}초 뒤부터 같음`);
  }
  for (const hz of [30, 60, 144, 165]) { const r = go('가만히', true, hz).run, at = r.shots.map(q => (q.x - r.x0) / (r.x - r.x0)); check(`${hz}번: 세 장면이 같은 자리에 남음`, at.length === 3 && Math.abs(at[1] - 0.31) < 0.02 && Math.abs(at[2] - 0.71) < 0.02 && r.shots.every(q => q.pic), at.join()); }
  { const a = go('가만히', true, 60).dirt, b = go('가만히', true, 165).dirt; check('흙의 양이 화면의 빠르기와 상관없음', a > 60 && Math.abs(a - b) <= 6, [a, b]); }
  /* 맞고 빠져나가는 대시, 크게 다친 기사, 벽에 막힌 대시 */
  { const a = go('맞고', false), b = go('맞고', true); check('맞고 나서: 규칙이 같음', a.log === b.log); check('맞고 나서도 세 장면', b.run.shots.length === 3); }
  { const a = go('가만히', false, 120, { hp: 8 }), b = go('가만히', true, 120, { hp: 8 }); let last = 0; a.pics.forEach((p, i) => { if (far(p, b.pics[i]) > 2) last = (i + 2) / 120 - a.end; }); check('크게 다쳐도 같은 때에 풀림', last <= 0.23, last); }
  { STAGES.dash = true; calm({ hold: true, foes: [], x: 20, y: 700 }); for (let i = 0; i < 20; i++) { step(1 / 60); draw(); } S.keys.add('KeyA'); S.dashCd = 0; G.dash(); let most = 0; for (let i = 0; i < 30; i++) { step(1 / 60); draw(); if (i > 3) most = Math.max(most, shotsOf()); } S.keys.clear(); check('벽에 막히면 제자리에 겹쳐 남기지 않음', most === 0, most); }
  /* 다시 시작하면 남지 않고, 끄면 곧바로 옛 그림 */
  go('가만히', true); S.dashCd = 0; G.dash(); step(1 / 60); step(1 / 60); draw(); calm(); check('다시 시작하면 지워짐', dash.run === null && shotsOf() === 0);
  { const g = G.cv.getContext('2d'), look = () => { S.on = true; S.shake = 0; const f = S.t; draw(); draw(); S.t = f; return new Uint32Array(g.getImageData(0, 0, G.cv.width, G.cv.height).data.buffer); };
    Math.random = () => 0.5; go('가만히', true, 60); Math.random = () => 0.5; for (const k in STAGES) STAGES[k] = false; const none = look(); STAGES.dash = true; check('게임 중에 켜면 곧바로 보임', far(look(), none) > 300); STAGES.dash = false; check('끄면 곧바로 되돌아옴', far(look(), none) === 0); for (const k in STAGES) STAGES[k] = true; }
  STAGES.dash = STAGES.sharp = STAGES.light = STAGES.depth = true; Math.random = real;
}
