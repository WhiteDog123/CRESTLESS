// 맞은 방향이 보이는 타격(fx/impact.js): 끄면 옛 그림이고, 상처가 몸과 함께 돌고 가려지고 사라지는지, 화면의 빠르기와 상관없는지
import { blows, flexing, scarsOf } from '../src/fx/impact.js';
import { load } from '../src/fx/ground.js';
import { blind, kit, F } from './_kit.js';
export default function (G) {
  const { S, STAGES, FOES, cv, step, draw, check, note, hitFoe, ATTACK } = G, { boss, calm, run } = kit(G), g = cv.getContext('2d'), real = Math.random; let seed = 1;
  Math.random = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const pixels = () => { const s = seed; S.on = true; S.shake = 0; draw(); draw(); seed = s; return new Uint32Array(g.getImageData(0, 0, cv.width, cv.height).data.buffer); }, far = (a, b) => a.reduce((n, v, i) => n + (v !== b[i] ? 1 : 0), 0);
  const wait = () => blind(G, () => { const s = seed; S.on = true; S.shake = 0; for (let i = 0; i < 80; i++) draw(); seed = s; });
  const clear = () => { seed = 5; calm(); S.hold = true; S.foes = []; S.shots = []; S.bits = []; S.wrecks = []; S.t = 100; S.parryA = S.fireA = S.shoveA = S.healA = -9; seed = 5; };
  const put = (kind, x, y, o = {}) => { G.spawn(kind); const e = S.foes.at(-1); Object.assign(e, { x: S.x + x, y: S.y + y, drop: 0, cd: 99, face: Math.PI }, o); return e; }, body = e => new Uint32Array(e.look.img[0].getContext('2d').getImageData(0, 0, 176, 176).data.buffer);
  const state = () => JSON.stringify([seed, S.stop, S.shake, S.hp, S.foes.map(e => [e.x, e.y, e.hp, e.state, e.t, e.stun, e.kx]), S.bits.map(b => [b.x, b.y, b.z, b.t]), S.rings.map(r => [r.x, r.y, r.r, r.t]), S.wrecks.map(w => w.bits.map(p => [p.x, p.y, p.z, p.r, p.low]))]);

  const HALF = G.KIND.boss.hp * G.KIND.boss.half, TYPES = [['cut', 260], ['bullet', 160], ['bullet', 420], ['impact', 700], ['impact', 420]];
  for (const k in STAGES) STAGES[k] = k !== 'sharp';

  /* 켜면 보이고, 끄면 곧바로 옛 그림이고, 다 끝나면 흔적이 없음 */
  for (const light of [true, false]) {
    STAGES.light = light; STAGES.impact = true; clear(); const e = put('shoot', 110, 0, { hp: 50 }); step(F); draw(); for (const [t, p] of TYPES) { hitFoe(e, 1, 0.2, p, t); for (let i = 0; i < 9; i++) step(F); } wait(); /* 벽의 그늘이 다 바뀌기를 기다림 */ const on = pixels(); STAGES.impact = false; pixels(); const off = pixels(); STAGES.impact = true; check('켜면 보임 ' + light, far(on, off) > 300, far(on, off)); STAGES.impact = false; pixels(); const b = far(off, pixels()); check('끄면 되돌아옴 ' + light, b === 0, b);
    S.foes = []; for (let i = 0; i < 330; i++) { S.keys.clear(); step(F); } wait(); STAGES.impact = true; const later = pixels(); STAGES.impact = false; check('다 끝나면 흔적이 없음', far(later, pixels()) === 0 && !blows().hits && !blows().bits, JSON.stringify(blows()));
  }
  STAGES.light = STAGES.impact = true;

  blind(G); /* 여기부터 화면은 보지 않음 */
  /* 상처: 돌아서면 가려지고, 다시 돌아오면 같은 자리에 보임 */
  for (const kind of ['shoot', 'charge']) {
    clear(); const e = put(kind, 110, 0, { hp: 50, face: Math.PI / 2 }), think = FOES[kind].think; FOES[kind].think = () => {}; for (let i = 0; i < 30; i++) { step(F); draw(); } if (kind === 'charge') hitFoe(e, 1, -1.27, 0, 'cut'); hitFoe(e, 1, -1.27, 0, kind === 'shoot' ? 'bullet' : 'impact'); for (let i = 0; i < 110; i++) { step(F); draw(); }
    const look = a => { e.face = a; draw(); return scarsOf(e).at(-1).see; }, a = look(Math.PI / 2), b = look(-Math.PI / 2), c = look(Math.PI / 2); check(kind + ' 앞의 상처가 보임', !!a); check(kind + ' 돌아서면 가려짐', !b, JSON.stringify(b)); check(kind + ' 되돌아오면 같은 자리', !!c && Math.hypot(c[0] - a[0], c[1] - a[1]) < 1.5, JSON.stringify([a, c]));
    let jump = 0, gone = 0, pre = a; for (let i = 1; i <= 120; i++) { const p = look(Math.PI / 2 + i / 120 * 2 * Math.PI); if (p && pre) jump = Math.max(jump, Math.hypot(p[0] - pre[0], p[1] - pre[1])); if (!p) gone++; pre = p; } check(kind + ' 도는 동안 튀지 않음', jump < 6 && gone > 10, jump.toFixed(1) + ' ' + gone); FOES[kind].think = think;
  }
  /* 장갑이 터져 나가면 상처도 함께, 다시 시작하면 모두 비워짐 */
  { S.hold = false; const e = boss(1, { state: 'shoot' }); step(F); draw(); hitFoe(e, 1, 2.8, 0, 'bullet'); step(F); draw(); check('보스의 총상', scarsOf(e).length === 1 && flexing(e)); check('막힌 총탄은 긁힌 자국만', (e.state = 'rest', e.t = 9, hitFoe(e, 1, 2.8, 0, 'bullet'), scarsOf(e).at(-1).what === 'graze' && e.hp === G.KIND.boss.hp - 1)); run(1.3, () => { S.inv = 9; draw(); e.t = 9; }); check('긁힌 자국은 사라짐', scarsOf(e).length === 1, scarsOf(e).length); hitFoe(e, e.hp - HALF + 1, 2.8, 0, 'cut'); check('흉폭화가 시작됨', e.state === 'molt' && scarsOf(e).length === 2); run(1, () => { S.inv = 9; draw(); }); check('장갑과 함께 상처가 떨어져 나감', e.phase === 2 && !scarsOf(e).length); hitFoe(e, 1, 2.8, 0, 'cut'); }
  G.restart(); check('다시 시작하면 비워짐', !blows().hits && !blows().bits && S.foes.every(e => !scarsOf(e).length));

  /* 총상과 상처의 수는 정해진 만큼만 */
  { clear(); const e = put('charge', 110, 0, { hp: 99 }); step(F); draw(); for (let i = 0; i < 40; i++) { hitFoe(e, 1, i * 0.9, 0, i % 2 ? 'cut' : 'bullet'); step(F); draw(); } const l = scarsOf(e), small = l.filter(q => q.small).length; check('상처의 수', small <= 8 && l.length - small <= 9, small + ' ' + l.length); check('부품마다 총상의 값', ['shoot', 'charge', 'boss'].every(k => FOES[k].wounds.hole.most > 0)); }

  /* 화면의 빠르기: 꺾임이 끝나는 때, 긁은 자국과 조각의 양, 맞은 자리의 빛이 끝나는 때 */
  const time = hz => { clear(); const e = put('shoot', 110, 0, { hp: 50 }); step(1 / hz); draw(); hitFoe(e, 1, 0.2, 420, 'impact'); let end = 0, bits = 0, light = 0, t = 0; while (t < 1.5) { t += 1 / hz; step(1 / hz); draw(); if (flexing(e)) end = t; if (blows().hits) light = t; bits += blows().bits / hz; } return { end, light, bits, marks: load('impact')[0] }; };
  const all = [30, 60, 144, 165].map(hz => [hz, time(hz)]), base = all[1][1]; for (const [hz, o] of all) { note(hz + '번: ' + JSON.stringify(o)); check(hz + '번의 때와 양이 같음', Math.abs(o.end - base.end) < 0.05 && Math.abs(o.light - base.light) < 0.05 && Math.abs(o.marks / base.marks - 1) < 0.2 && Math.abs(o.bits / base.bits - 1) < 0.25 && base.marks > 10, JSON.stringify([o, base])); }
  G.restart(); calm(); for (const k in STAGES) STAGES[k] = true; Math.random = real;
}
