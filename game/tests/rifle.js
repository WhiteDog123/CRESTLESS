// 라이플 일반 사격(fx/rifle.js): 네 조합(impact, rifle)에서 규칙이 같고, 맞은 조각은 하나만 나오고, impact 는 탄이 닿을 때 나오는지
import { blows, scarsOf } from '../src/fx/impact.js';
import { volley, white } from '../src/fx/rifle.js';
import { blind, kit, F } from './_kit.js';
export default function (G) {
  const { S, STAGES, cv, step, draw, check, note } = G, { calm, boss } = kit(G), g = cv.getContext('2d'), real = Math.random; let seed = 1;
  Math.random = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const pixels = () => { const s = seed; S.on = true; S.shake = 0; draw(); draw(); seed = s; return new Uint32Array(g.getImageData(0, 0, cv.width, cv.height).data.buffer); }, far = (a, b) => a.reduce((n, v, i) => n + (v !== b[i] ? 1 : 0), 0);
  const clear = () => { seed = 5; calm(); S.hold = true; S.foes = []; S.shots = []; S.bits = []; S.wrecks = []; S.beams = []; Object.assign(S, { t: 100, weapon: 1, rmb: false, ammo: 3, reload: 0, fireCd: 0, bloom: 1, parryA: -9, fireA: -9, shoveA: -9, healA: -9 }); seed = 5; };
  const put = (kind, x, y, o = {}) => { G.spawn(kind); const e = S.foes.at(-1); Object.assign(e, { x: S.x + x, y: S.y + y, drop: 0, cd: 99, face: Math.PI }, o); return e; };
  const aim = (x, y) => { S.mx = S.x + x - S.cx; S.my = (S.y + y) * 0.6 - 20 - S.cy; }, pull = () => { S.fireCd = 0; S.reload = 0; S.ammo = 3; S.lmb = 0.1; };
  const state = () => JSON.stringify([seed, S.stop, S.shake, S.hp, S.x, S.y, S.vx, S.ammo, S.fireA, S.foes.map(e => [e.x, e.y, e.hp, e.state, e.t, e.stun, e.kx]), S.beams.map(b => [b.x1, b.y1, b.z1, b.x2, b.y2, b.t]), S.bits.map(b => [b.x, b.y, b.z, b.t]), S.rings.map(r => [r.x, r.y, r.r, r.t]), S.wrecks.map(w => w.bits.map(p => [p.x, p.y, p.z, p.r]))]);

  /* 규칙: 맞음, 부숨, 빗나감, 벽, 조준 사격, 보스가 튕김과 맞음 */
  const COMBOS = [[false, false], [true, false], [false, true], [true, true]], set = ([a, b]) => { STAGES.impact = a; STAGES.rifle = b; };
  const story = combo => blind(G, () => tale(combo));
  function tale(combo) {
    for (const k in STAGES) STAGES[k] = k !== 'sharp'; set(combo); clear(); const log = []; let seen = 0; put('shoot', 130, 5, { hp: 3 }); put('charge', 60, -120, { hp: 1 }); put('shoot', -190, 40, { hp: 9 });
    const go = n => { for (let i = 0; i < n; i++) { S.hp = 100; S.inv = 9; step(F); draw(); log.push(state()); seen = Math.max(seen, volley().shots); } };
    for (const [x, y, crit] of [[130, 5], [130, 5], [60, -120], [20, 200], [-190, 40], [130, 5], [-190, 40, true], [-190, 40]]) { aim(x, y); S.rmb = !!crit; if (crit) S.bloom = 0; pull(); go(14); } S.rmb = false; go(40);
    S.hold = false; seed = 9; const e = boss(1, { state: 'rest', t: 9 }); for (const s of ['rest', 'shoot', 'shoot']) { e.state = s; e.age = 1; e.t = 9; S.weapon = 1; aim(e.x - S.x, e.y - S.y); pull(); go(16); } return [log, seen];
  }
  { const [base, n] = story(COMBOS[0]); check('탄이 나감', n > 0, n); for (const c of COMBOS.slice(1)) { const [log] = story(c), i = log.findIndex((v, k) => v !== base[k]); check('규칙이 같음 impact, rifle ' + c, i < 0, i + ' ' + (log[i] || '').slice(0, 260) + ' / ' + (base[i] || '').slice(0, 260)); } }

  /* 때: rifle 이 켜져 있으면 impact 는 탄이 닿을 때, 꺼져 있으면 바로. 피해는 늘 바로 */
  for (const k in STAGES) STAGES[k] = k !== 'sharp';
  for (const hz of [30, 60, 144, 165]) for (const [r, x] of [[false, 200], [true, 90], [true, 260]]) blind(G, () => {
    STAGES.impact = true; STAGES.rifle = r; clear(); S.foes = [put('shoot', x, 0, { hp: 50 })]; const e = S.foes[0]; G.FOES.shoot.think = () => {}; for (let i = 0; i < 30; i++) step(F); Object.assign(e, { x: S.x + x, y: S.y }); aim(x, 0); S.bloom = 0; pull(); let hurt = -1, seen = -1, glow = -1, t = 0; while (t < 0.4) { t += 1 / hz; step(1 / hz); draw(); if (hurt < 0 && e.hp < 50) hurt = t; if (seen < 0 && scarsOf(e).length) seen = t; if (glow < 0 && white(e)) glow = t; }
    const late = seen - hurt; check(hz + '번 ' + (r ? '탄이 닿을 때 ' : '바로 ') + x, hurt > 0 && (r ? late > 0 && late <= 0.095 + 1 / hz : late === 0), [hurt, seen]); check(hz + '번 번쩍임이 ' + (r ? '탄이 닿을 때 ' : '바로 ') + '시작함 ' + x, glow === seen, [glow, seen]); if (r) note(hz + '번 ' + x + ': ' + late.toFixed(3));
  });
  /* 번쩍임: 그 그림이 정말 하얘지고, 앞의 번쩍임은 이어지고, 다른 공격과 부수는 한 발은 바로 */
  const shootIt = () => { const luck = Math.random; Math.random = () => 0; pull(); step(F); Math.random = luck; }; /* 퍼지지 않고 가운데로 */
  for (const [kind, x] of [['shoot', 260], ['charge', 260], ['boss', 200]]) {
    STAGES.rifle = true; clear(); let e; if (kind === 'boss') { S.hold = false; e = boss(1, { state: 'shoot', age: 1, t: 9 }); G.FOES.boss.wasStep = G.FOES.boss.step; G.FOES.boss.step = (b, dt) => { b.flash = Math.max(0, b.flash - dt); }; e.x = S.x + x; e.y = S.y; } else { e = put(kind, x, 0, { hp: 50 }); G.FOES[kind].think = () => {}; }
    const pale = () => { const c = e.look.img[0], d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0, all = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) { all++; if (d[i] + d[i + 1] + d[i + 2] > 560) n++; } return n / all; };
    for (let i = 0; i < 10; i++) step(F); draw(); draw(); const calmed = pale(); aim(e.x - S.x, 0); const hp = e.hp; shootIt(); draw(); const early = pale(), was = white(e); let n = 0; while (!white(e) && n++ < 10) step(F); draw(); const late = pale(); check(kind + ' 탄이 닿을 때 하얘짐', e.hp < hp && !was && early < calmed + 0.1 && late > early + 0.1 && n > 1, [calmed, early, late, n]);
    shootIt(); check(kind + ' 앞의 번쩍임이 이어짐', white(e)); for (let i = 0; i < 30; i++) step(F); check(kind + ' 번쩍임이 끝남', !white(e));
    shootIt(); G.hitFoe(e, 0.1, 0, 0, 'cut'); check(kind + ' 다른 공격은 바로', white(e)); if (kind === 'boss') { G.FOES.boss.step = G.FOES.boss.wasStep; delete G.FOES.boss.wasStep; } else { for (let i = 0; i < 30; i++) step(F); e.hp = 0.1; shootIt(); check(kind + ' 부수는 한 발은 바로', e.hp <= 0 && white(e), [e.hp, e.flash]); }
  }
  /* 화면의 빠르기: 맞은 뒤의 양 */
  const amount = hz => { STAGES.impact = false; clear(); aim(40, 180); pull(); let top = 0, end = 0, t = 0; while (t < 1.2) { t += 1 / hz; step(1 / hz); const v = volley(); top = Math.max(top, v.bits); if (v.bits || v.shots) end = t; } return [top, end]; }, base = amount(60);
  for (const hz of [30, 144, 165]) { const v = amount(hz); check(hz + '번의 양과 끝', Math.abs(v[0] - base[0]) <= 2 && Math.abs(v[1] - base[1]) < 0.15, JSON.stringify([v, base])); }

  /* 켜면 보이고, 끄면 옛 그림이고, 다 끝나면 흔적이 없음 */
  clear(); put('shoot', 130, 0, { hp: 50 }); aim(130, 0); for (let i = 0; i < 30; i++) step(F); aim(130, 0); S.bloom = 0; pull(); for (let i = 0; i < 5; i++) step(F);
  const shot = c => { set(c); for (let i = 0; i < 6; i++) pixels(); return pixels(); }; for (let i = 0; i < 6; i++) shot(COMBOS[0]); /* 벽의 그늘이 다 바뀌기를 기다림 */ const none = shot(COMBOS[0]), only = shot(COMBOS[2]), both = shot(COMBOS[3]); check('켜면 보임', far(none, only) > 200, far(none, only)); check('impact 가 있으면 맞은 별을 쉼', far(only, both) > 30, far(only, both)); const back = far(none, shot(COMBOS[0])); check('끄면 되돌아옴', back === 0, back);
  S.foes = []; for (let i = 0; i < 400; i++) { S.keys.clear(); step(F); } STAGES.impact = STAGES.rifle = true; blind(G, () => { const s = seed; S.shake = 0; for (let i = 0; i < 80; i++) draw(); seed = s; }); const later = pixels(); STAGES.rifle = false; check('다 끝나면 흔적이 없음', far(later, pixels()) === 0 && !volley().shots && !volley().bits && !volley().pocks, JSON.stringify(volley()));
  STAGES.rifle = true; clear(); put('shoot', 200, 0, { hp: 50 }); aim(200, 0); pull(); step(F); G.restart(); for (let i = 0; i < 12; i++) step(F); check('다시 시작하면 비워짐', !volley().shots && !blows().hits);
  calm(); for (const k in STAGES) STAGES[k] = true; Math.random = real;
}
