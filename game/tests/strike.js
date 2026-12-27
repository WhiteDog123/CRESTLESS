// 타격(strike 단계): 건너뛰는 때와 풀리는 때가 화면의 빠르기와 상관없이 같고, 칼빛이 그려진 칼날과 맞고, 맞는 때와 후딜은 그대로인지
import { build } from '../src/art/hero-model.js';
import { at } from '../src/art/sprite.js';
import { plan, reachOf, strike, sweepAt } from '../src/art/strike.js';
import { blind, kit } from './_kit.js';
export default function (G) { blind(G); /* 화면은 보지 않음 */
  const { S, STAGES, Hero, step, draw, check, note, takeHit } = G, { calm, foe } = kit(G), x = Hero.art.getContext('2d'), real = Math.random; for (const k in STAGES) STAGES[k] = !['light', 'sharp', 'life'].includes(k); /* 구름이 지나면 몸의 밝기가 바뀌고, life 는 서서 숨을 쉬므로. sharp 는 기사의 그림과 상관없이 느리기만 함 */
  const grab = () => new Uint32Array(x.getImageData(0, 0, Hero.N, Hero.N).data.buffer), far = (a, b) => { let n = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) n++; return n; }, aim = () => { S.mx = S.x - S.cx + 150; S.my = S.y * 0.6 - S.cy + 20; };
  const alone = (o, F = 1 / 60) => { Math.random = () => 0.4; calm({ hold: true, foes: [], ...o }); S.fireA = S.parryA = S.shoveA = S.healA = -9; S.hp = 100; for (let i = 0; i < 0.7 / F; i++) { aim(); S.inv = 9; step(F); draw(); } }, slash = i => { S.combo = i; S.comboT = 0.4; S.lmb = 0.1; };

  /* 칼날의 끝: 그려진 자세와 칼빛의 자세 */
  const tip = Q => { const m = build(Q, 0, true, null), v = m.parts[0].fin(at({ o: m.hand, r: Q.gun }, [0, 4 + (22 + 16 * Q.blade) * Q.arm[1], 0])), a = Q.yaw * Math.PI / 180; return [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a), v[2]]; };
  Hero.strike.on = true;
  for (const [i, D, a, b] of [[0, 0.2, 0.053, 0.19], [1, 0.2, 0.053, 0.19], [2, 1, 0.08, 0.52], [2, 1, 0.548, 0.64]]) { let most = 0; const w = { i, a: S.face, d: { t: D } }; for (let t = a; t < b; t += 0.003) { const arm = reachOf(i, t, D), P = plan({ ...S, swing: { ...w, t }, boost: false }, { P: {}, k: 's' }).P, p = tip({ ...P, arm }), q = tip({ ...sweepAt(i, t, D), arm }); most = Math.max(most, Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])); } check(`${i + 1}타의 칼빛이 칼날과 맞음 ${a}`, most < 0.5, most); }

  /* 화면의 빠르기: 3타를 다 풀고 멈출 때, 후딜이 끝날 때, 맞는 때. 끈 것과 켠 것 */
  const time = (hz, on) => {
    const F = 1 / hz; STAGES.strike = on; STAGES.wing = false; alone({ weapon: 2 }, F); G.spawn('shoot'); const e = S.foes[0]; Object.assign(e, { x: S.x + 60, y: S.y, drop: 0, cd: 99, hp: 9 }); slash(2);
    let t0 = -1, hit = 0, end = 0, stop = 0, pre = null, hold = 0; for (let i = 0; i < 1.5 * hz; i++) { aim(); S.inv = 9; if (S.foes[0]) S.foes[0].cd = 99; step(F); draw(); const w = S.swing; if (w && t0 < 0) t0 = S.t - w.t; const t = S.t - t0; if (!hit && e.hp < 9) hit = t; if (w) end = t; const now = grab(); if (pre && w && t > 0.6 && far(now, pre) > 60) stop = t; if (pre && w && t > 0.53 && t < 0.72 && far(now, pre) <= 60) hold += F; pre = now; }
    STAGES.wing = STAGES.strike = true; return { hit, end, stop, hold };
  };
  const all = [30, 60, 144, 165].map(hz => [hz, time(hz, true), time(hz, false)]), base = all[2][1];
  for (const [hz, a, b] of all) { const s = 1.6 / hz + 0.006; check(`${hz}번: 맞는 때와 후딜이 끈 것과 같음`, Math.abs(a.hit - b.hit) < 1e-6 && Math.abs(a.end - b.end) < 1e-6 && a.hit > 0, JSON.stringify([a, b])); check(`${hz}번: 풀리는 때가 같음`, Math.abs(a.stop - base.stop) < s && a.stop > 0.85 && a.stop < 1.05, a.stop); note(`${hz}번: 맞음 ${a.hit.toFixed(3)}, 붙듦 ${a.hold.toFixed(3)}, 풀림이 끝남 ${a.stop.toFixed(3)}, 후딜 끝 ${a.end.toFixed(3)}`); }

  /* 1타: 0.04초 전에는 준비 자세 그대로, 지나면 타격 자세 */
  for (const hz of [30, 60, 144, 165]) { const F = 1 / hz; STAGES.wing = false; alone({ weapon: 2 }, F); slash(0); let ok = true; for (let i = 0; i < 0.2 * hz; i++) { aim(); step(F); draw(); const w = S.swing; if (w && Hero.A.cur.yaw * 0 === 0 && (Hero.A.cur.gun[2] > 0) !== (w.t < 0.04)) ok = false; } check(`${hz}번: 1타가 0.04초에 건너뜀`, ok); } STAGES.wing = true;

  /* 멈춤: 3타를 다 풀고 서면, 사격 뒤 조준을 이어 가면 */
  const still = what => { let pre = grab(), n = 0; for (let i = 0; i < 24; i++) { aim(); S.inv = 9; step(1 / 144); draw(); const now = grab(); n = Math.max(n, far(now, pre)); pre = now; } check(what, n === 0, n); }, wait = t => { for (let i = 0; i < t * 144; i++) { aim(); S.inv = 9; step(1 / 144); draw(); } };
  alone({ weapon: 2 }); slash(2); wait(1.7); still('3타 뒤에 서면 완전히 멈춤'); alone({ weapon: 1 }); S.rmb = true; wait(1); S.lmb = 0.1; wait(1.9); still('쏘고 다시 조준을 마치면 완전히 멈춤'); S.rmb = false;

  /* 래밍: 들이받으면 자세가 바뀌고, 맞은 자세를 덮지 않음 */
  { const e = foe('charge', 40, { hp: 9, cd: 99, state: 'move' }); S.dx = 1; S.dy = 0; S.boost = true; S.pow = 1; S.keys.add('KeyD'); S.keys.add('Space'); let slam = false; for (let i = 0; i < 40; i++) { step(1 / 60); draw(); if (Hero.A.k === 'slam') slam = true; } check('래밍이 닿으면 들이받는 자세', slam && e.hp < 9, e.hp); S.keys.clear(); }
  alone({ weapon: 1 }); strike.ram = S.t; S.inv = 0; takeHit(2, 9, 9); draw(); check('맞은 자세가 먼저', Hero.A.k === 'hurt', Hero.A.k);

  /* 켜고 끄면 곧바로 */
  alone({ weapon: 2 }); slash(0); wait(0.1); const on = grab(); STAGES.strike = false; draw(); const off = grab(); STAGES.strike = true; draw(); check('켜고 끄면 곧바로 바뀜', far(on, off) > 100 && far(grab(), on) === 0, [far(on, off), far(grab(), on)].join());
  S.hold = false; S.keys.clear(); Math.random = real;
}
