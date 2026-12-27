// 보스의 무게(fx/weight.js): 화면의 빠르기와 상관없이 땅과 풀의 양과 길이가 같고, 떨어진 프레임에서도 값이 커지지 않는지
import { heft, wash } from '../src/fx/weight.js';
import { load } from '../src/fx/ground.js';
import { kit, F } from './_kit.js';
export default function (G) {
  const { S, STAGES, FOES, step, check, note } = G, { boss, calm } = kit(G), real = Math.random; let seed = 1;
  Math.random = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const ready = (phase, o) => { seed = 5; const e = boss(phase, o); S.t = 100; e.v.t = undefined; e.x = 700; e.y = 1815; e.face = 0; S.x = 1150; S.y = 1815; S.hp = 100; seed = 5; return e; }, guard = () => { S.hp = 100; S.inv = 9; S.keys.clear(); };

  /* 보스가 늘 같은 때에 같은 길을 가게 함: [상태, 끝나는 때, 바라보는 쪽, 빠르기] */
  const PLAN = [['aim', 0.7, 0, 0], ['rush', 1.3, 0, 700], ['aim', 1.65, Math.PI, 0], ['rush', 2.25, Math.PI, 700], ['shoot', 2.5, 0, 0], ['aim', 9, 0, 0]], walk = FOES.boss.step; let clock = 0;
  FOES.boss.step = (e, dt) => { let left = dt; while (left > 1e-9) { const q = PLAN.find(p => clock < p[1] - 1e-9), d = Math.min(left, q[1] - clock); if (e.state !== q[0] || e.face !== q[2]) { e.state = q[0]; e.face = q[2]; e.age = 0; } e.x += Math.cos(q[2]) * q[3] * d; e.age += d; clock += d; left -= d; e.t = q[1] - clock; e.left = q[3] * e.t; } };
  /* 양과 길이: 같은 돌진을 여러 빠르기로 */
  const run = (phase, pace) => {
    STAGES.weight = true; const e = ready(phase), sum = { segs: 0, lumps: 0, dents: 0, thuds: 0, puffs: 0, clods: 0, sway: 0 }; let t = 0, i = 0, top = 0, at = 0; S.shots = []; clock = 0;
    while (t < 3.2) { const dt = pace(i++); t += dt; guard(); step(dt); const h = heft(), l = load('weight'); for (const k in h) if (k in sum) sum[k] += h[k] * dt; sum.puffs += l[1] * dt; sum.clods += l[2] * dt; if (t >= at) { at += 0.05; for (let x = 640; x < 1200; x += 40) for (const y of [1740, 1780, 1850, 1890]) { const w = wash({ x, y }); if (w) { sum.sway += Math.abs(w[0]) * 0.05; top = Math.max(top, w.every(Number.isFinite) ? Math.abs(w[0]) : Infinity); } } } }
    return { sum, top };
  };
  for (const phase of [1, 2]) {
    const base = run(phase, () => F); check(`돌진이 자국을 남김 ${phase}`, base.sum.segs > 50 && base.sum.sway > 20, JSON.stringify(base));
    for (const fps of [30, 144, 165]) { const got = run(phase, () => 1 / fps), off = Object.keys(base.sum).map(k => [k, Math.round((got.sum[k] / base.sum[k] - 1) * 100)]), line = off.map(o => o.join(' ') + '%').join(', '); note(`${phase}단계 ${fps}번: ${line}`); check(`${phase}단계 ${fps}번의 양이 60번과 비슷함`, off.every(([k, v]) => Math.abs(v) <= (k === 'puffs' || k === 'clods' ? 25 : 15)), line); }
    for (const [name, pace] of [['가끔 떨어짐', i => i % 12 ? F : 0.033], ['멈춘 프레임과 아주 긴 프레임', i => i % 30 === 9 ? 0 : i % 30 === 19 ? 0.3 : F]]) { const { top } = run(phase, pace); check(`풀의 눕힘이 커지지 않음 ${phase}단계 ${name}`, top > 1 && top < base.top * 1.5 + 4, `${top} / ${base.top}`); }
  }
  FOES.boss.step = walk; G.restart(); calm(); Math.random = real;
}
