// 맞은 방향이 보이는 타격(fx/impact.js): 켜고 꺼도 규칙이 같은지. 그림은 impact-scar.js
import { scarsOf } from '../src/fx/impact.js';
import { blind, kit, F } from './_kit.js';
export default function (G) { blind(G); /* 화면은 보지 않음 */
  const { S, STAGES, FOES, cv, step, draw, check, note, hitFoe, ATTACK } = G, { boss, calm, run } = kit(G), g = cv.getContext('2d'), real = Math.random; let seed = 1;
  Math.random = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const pixels = () => { const s = seed; S.on = true; S.shake = 0; draw(); draw(); seed = s; return new Uint32Array(g.getImageData(0, 0, cv.width, cv.height).data.buffer); }, far = (a, b) => a.reduce((n, v, i) => n + (v !== b[i] ? 1 : 0), 0);
  const clear = () => { seed = 5; calm(); S.hold = true; S.foes = []; S.shots = []; S.bits = []; S.wrecks = []; S.t = 100; S.parryA = S.fireA = S.shoveA = S.healA = -9; seed = 5; };
  const put = (kind, x, y, o = {}) => { G.spawn(kind); const e = S.foes.at(-1); Object.assign(e, { x: S.x + x, y: S.y + y, drop: 0, cd: 99, face: Math.PI }, o); return e; }, body = e => new Uint32Array(e.look.img[0].getContext('2d').getImageData(0, 0, 176, 176).data.buffer);
  const state = () => JSON.stringify([seed, S.stop, S.shake, S.hp, S.foes.map(e => [e.x, e.y, e.hp, e.state, e.t, e.stun, e.kx]), S.bits.map(b => [b.x, b.y, b.z, b.t]), S.rings.map(r => [r.x, r.y, r.r, r.t]), S.wrecks.map(w => w.bits.map(p => [p.x, p.y, p.z, p.r, p.low]))]);

  /* 규칙: 다섯 대를 여러 속성으로 때리고 부숨(적이 넷을 넘으면 두 프레임에 한 번만 그림). 이웃 단계를 끈 채로도 */
  const HALF = G.KIND.boss.hp * G.KIND.boss.half, TYPES = [['cut', 260], ['bullet', 160], ['bullet', 420], ['impact', 700], ['impact', 420]];
  function story(on, rest) {
    for (const k in STAGES) STAGES[k] = rest && k !== 'sharp'; STAGES.impact = on; clear(); const log = [], spots = [[90, 0], [-90, 30], [40, 110], [-60, -100], [130, 90], [200, -60]]; spots.forEach(([x, y], i) => put(i % 2 ? 'charge' : 'shoot', x, y, { hp: i < 3 ? 1 : 5, cd: 0.4 + i * 0.2, drop: i > 3 ? 0.55 : 0 })); /* 뒤의 둘은 내려앉으며 맞음 */
    for (let i = 0; i < 270; i++) { S.hp = 100; S.inv = 9; if (i % 17 === 9 || i === 36) { const e = i === 36 ? S.foes.at(-1) : S.foes[i % Math.max(1, S.foes.length)], [type, push] = TYPES[i / 17 % 5 | 0]; if (e) hitFoe(e, 1, i, push, type); } step(F); draw(); log.push(state()); } return log;
  }
  for (const rest of [true, false]) { const a = story(true, rest), b = story(false, rest), i = a.findIndex((v, k) => v !== b[k]); check('켜고 꺼도 규칙이 같음, 다른 단계 ' + rest, i < 0, i + ' ' + (a[i] || '').slice(0, 260) + ' / ' + (b[i] || '').slice(0, 260)); check('부서지는 적이 있었음', S.wrecks.length > 1, S.wrecks.length); }
  const last = on => { STAGES.impact = on; S.hold = false; seed = 5; const e = boss(1, { state: 'shoot' }), log = []; S.t = 100; const go = n => { for (let i = 0; i < n; i++) { S.hp = 100; S.inv = 9; step(F); draw(); log.push(state()); } }; for (const [t, p] of [['bullet', 0], ['cut', 0], ['impact', 0], ['bullet', 0]]) { e.state = 'shoot'; e.age = 1; hitFoe(e, 1, 2.8, p, t); go(20); } e.state = 'rest'; hitFoe(e, e.hp - HALF + 1, 2.8, 0, 'cut'); go(200); e.state = 'heat'; e.t = 9; for (const t of ['cut', 'impact']) { hitFoe(e, 1, 0.3, 0, t); go(30); } hitFoe(e, 99, 0, 0, 'cut'); go(270); return [log, S.wrecks.length, scarsOf(e).length]; };
  for (const k in STAGES) STAGES[k] = k !== 'sharp'; { const [a, n, left] = last(true), [b] = last(false), i = a.findIndex((v, k) => v !== b[k]); check('보스의 최후까지 규칙이 같음', i < 0 && n > 0, i + ' ' + n); check('보스의 최후까지 상처가 남아 있었음', left === 2, left); }

  G.restart(); calm(); for (const k in STAGES) STAGES[k] = true; Math.random = real;
}
