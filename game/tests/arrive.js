// 적의 착지(fx/arrive.js, art/settle.js): 끝나면 평소 자세와 한 점도 다르지 않고, 1초에 몇 번 그리든 양이 같은지
import { craters, crush, fallOf, landingOf } from '../src/fx/arrive.js';
import { load } from '../src/fx/ground.js';
import { sky } from '../src/view/sky.js';
import { blind, kit, F } from './_kit.js';
export default function (G) { blind(G); /* 화면은 보지 않음 */
  const { S, STAGES, step, draw, cv, check, note } = G, { calm } = kit(G), real = Math.random, all = { ...STAGES }, g = cv.getContext('2d'); let seed = 1; Math.random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const down = (kind, x, y, o = {}) => { G.spawn(kind); const e = S.foes.at(-1); Object.assign(e, { x: S.x + x, y: S.y + y, side: 1, cd: 99 }, o); return e; };
  const ready = s => { seed = s; calm({ inv: 99 }); S.hold = true; S.foes = []; S.wrecks = []; S.t = 50; sky.wind = 0; seed = s; }; /* 구름의 자리도 늘 같게 */
  const pic = e => new Uint32Array(e.look.img[0].getContext('2d').getImageData(0, 0, 176, 176).data.buffer), far = (a, b) => { let n = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) n++; return n; };

  /* 자세: 내려앉는 동안에는 다르고, 끝나면 같음. 기사를 피해 움직이는 채로 */
  const poses = (kind, on, hp) => { STAGES.arrive = on; ready(5); const e = down(kind, 200, 30, hp ? { hp } : {}), out = []; for (let i = 0; i < 90; i++) { step(F); draw(); if (e.drop <= 0) out.push(pic(e)); } return out; };
  for (const kind of ['shoot', 'charge']) for (const hp of [0, 1]) { const a = poses(kind, false, hp), b = poses(kind, true, hp), d = a.map((v, i) => far(v, b[i])), last = d.findLastIndex(v => v > 0) * F, name = kind + (hp ? ' 부서지기 직전' : ''); note(`${name}: 다른 점 ${d.filter((v, i) => i % 6 === 0).join(' ')}, 마지막 ${last.toFixed(2)}초`); check(name + ' 내려앉음', d[5] > 300, d[5]); check(name + ' 공격 예고(0.8초)보다 먼저 끝남', last > 0.4 && last < 0.63, last); }
  STAGES.arrive = true;

  /* 떨어지는 높이: 처음과 끝이 그대로이고 멈추지 않고 내려옴 */
  { ready(5); const e = down('shoot', 150, 0); let was = 9, ok = true, n = 0; while (e.drop > 0 && n++ < 60) { const h = fallOf(e); if (!(h <= was && h >= e.drop - 1e-9)) ok = false; was = h; step(F); } check('높이가 줄기만 함', ok && was < 0.05, was); check('닿은 때부터 셈', landingOf(e).t === 0, landingOf(e).t); }

  /* 1초에 몇 번 그리든, 아주 긴 프레임이 끼어도 */
  const amount = pace => { ready(9); const e = down('charge', 160, 0); let t = 0, i = 0, land = 0, sway = 0, top = 0, end = 0; const most = [0, 0, 0, 0]; while (t < 7) { const dt = pace(i++); step(dt); t += dt; if (!land && e.drop <= 0) land = t; load('arrive').forEach((v, k) => { most[k] = Math.max(most[k], v); }); if (land && t - land < 1) for (let x = -120; x <= 120; x += 40) { const q = { x: S.x + 160 + x, y: S.y + 20 }, w = crush(q); if (w) { sway += Math.abs(w[0]) * dt; top = Math.max(top, w.every(Number.isFinite) ? Math.abs(w[0]) : Infinity); } } if (craters().length) end = t; } return { land, sway, top, most, end }; };
  const base = amount(() => F); check('자국과 흙과 풀', base.sway > 5 && base.most[1] > 5 && base.most[2] > 15, JSON.stringify(base));
  for (const n of [30, 144, 165]) { const r = amount(() => 1 / n); note(`${n}번: 닿음 ${r.land.toFixed(3)} (${base.land.toFixed(3)}), 풀 ${r.sway.toFixed(1)} (${base.sway.toFixed(1)}), 먼지와 흙 ${r.most.slice(1, 3)} (${base.most.slice(1, 3)}), 사라짐 ${r.end.toFixed(2)} (${base.end.toFixed(2)})`); check(n + '번의 양', Math.abs(r.sway / base.sway - 1) < 0.12 && r.most.slice(1, 3).every((v, i) => Math.abs(v - base.most[i + 1]) <= 4) && Math.abs(r.end - base.end) < 0.08, JSON.stringify(r)); }
  { const r = amount(i => i % 20 === 19 ? 0.3 : F); check('아주 긴 프레임에서도 커지지 않음', r.top <= base.top + 1, r.top + ' ' + base.top); }
  Object.assign(STAGES, all); S.hold = false; Math.random = real;
}
