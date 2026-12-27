// 싸운 자리에 남는 것(fx/remains.js): 터진 자리에 남고, 웨이브가 끝나면 가라앉고, 끄면 옛 그림이며, 규칙과 난수를 건드리지 않는지
import { left, lowered, pressed, settled } from '../src/fx/remains.js';
import { blind, kit } from './_kit.js';
export default function (G) {
  const { S, STAGES, cv, step, draw, check } = G, { run, calm, boss } = kit(G), g = cv.getContext('2d'), real = Math.random; let seed = 1;
  Math.random = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const look = () => { S.on = true; S.shake = 0; const f = S.t, s = seed; draw(); draw(); S.t = f; seed = s; return new Uint32Array(g.getImageData(0, 0, cv.width, cv.height).data.buffer); }, far = (a, b) => a.reduce((n, v, i) => n + (v !== b[i] ? 1 : 0), 0);
  const box = (a, b) => { const o = [1e9, 1e9, 0, 0, 0]; a.forEach((v, i) => { if (v === b[i]) return; const x = i % cv.width, y = Math.floor(i / cv.width); o[0] = Math.min(o[0], x); o[1] = Math.min(o[1], y); o[2] = Math.max(o[2], x); o[3] = Math.max(o[3], y); o[4]++; }); return o.join(' '); }; /* 달라진 네모와 점의 수 */
  const D = G.DATA.look.remains, start = () => { calm(); S.hold = true; S.foes = []; S.x = 1010; S.y = 1150; run(0.5); }, kill = (x, y, kind = 'shoot', how = 'cut') => { G.spawn(kind); const e = S.foes.at(-1); Object.assign(e, { x, y, drop: 0, hp: 1, cd: 99 }); G.hitFoe(e, 9, 0.4, 200, how); S.stop = 0; }, stay = () => { S.foes.length || G.spawn('shoot'); Object.assign(S.foes[0], { x: 60, y: 1900, drop: 0, cd: 99, stun: 9 }); }, settle = () => blind(G, () => { for (let i = 0; i < 80; i++) draw(); }); /* 벽의 그늘이 다 바뀌기를 기다림 */

  /* 남고, 가라앉고, 아묾 */
  for (const flat of [false, true]) {
    STAGES.depth = !flat; const t = flat ? ' (옛 배경)' : ''; start(); kill(960, 1100); kill(1080, 1090, 'charge', 'impact'); stay(); run(4, stay); draw(); check('터진 자리마다 껍데기가 하나씩' + t, left().spots === 2 && left().hulls === 2, JSON.stringify([left().spots, left().hulls]));
    check('껍데기에 넘긴 옛 잔해는 그리지 않음' + t, S.wrecks.filter(w => w.scorch).every(settled)); settle(); const on2 = look(); STAGES.remains = false; const off = look(); check('켜면 보임' + t, far(on2, off) > 200, far(on2, off)); STAGES.remains = true; look(); STAGES.remains = false; check('끄면 곧바로 옛 그림' + t, far(off, look()) === 0); STAGES.remains = true;
    S.foes = []; S.left = {}; run(5); draw(); check('웨이브가 끝나면 가라앉음' + t, left().hulls === 0 && left().list.every(o => o.gone), left().hulls); check('그을린 자국은 남음' + t, left().spots === 2);
    run(D.life); S.wrecks = []; settle(); const late = look(); STAGES.remains = false; check('다 아물면 흔적이 없음' + t, left().spots === 0 && far(late, look()) === 0, left().spots + box(late, look())); STAGES.remains = true;
  }
  STAGES.depth = true;
  /* 풀은 바깥으로 눕고 낮아짐 */
  start(); kill(500, 1780); S.x = 500; S.y = 1840; stay(); run(2, stay); draw(); { const o = left().list[0], a = pressed({ x: o.x + 12, y: o.y }), b = pressed({ x: o.x - 12, y: o.y }); check('풀밭으로 앎', o.soft); check('풀이 바깥으로 누움', a && b && a[1] === 1 && b[1] === -1 && a[0] > 0.8, JSON.stringify([a, b])); check('멀리 있는 풀은 그대로', !pressed({ x: o.x + 60, y: o.y })); check('키 큰 풀도 낮게 누움', lowered(24, 1) <= 7 && lowered(5, 1) === 5 && lowered(24, 0) === 24); }
  /* 여러 대가 터져도 껍데기는 정한 수까지 */
  start(); for (let i = 0; i < D.most + 3; i++) { kill(800 + i * 50, 1100); stay(); run(0.4, stay); } run(6, stay); draw(); check('껍데기의 수', left().list.filter(o => !o.gone).length === D.most, left().list.filter(o => !o.gone).length);
  /* 보스는 남기지 않음 */
  { S.hold = false; const e = boss(2, { hp: 1, state: 'rest', t: 9 }), n = left().spots; S.hold = true; G.Boss.hit(e, 99, 0, 'cut'); run(8); check('보스의 자리에는 남기지 않음', left().spots === n, left().spots); }
  G.restart(1); check('다시 시작하면 비워짐', left().spots === 0 && !left().list.length);
  /* 규칙과 난수 */
  blind(G); const story = on => { STAGES.remains = on; seed = 9; G.restart(2); calm(); S.wave = 2; const log = []; run(9, t => { S.hp = 100; if (S.foes[0] && !(S.foes[0].drop > 0) && Math.floor(t * 60) % 50 === 0) G.hitFoe(S.foes[0], 999, 0.4, 200, 'cut'); if (Math.floor(t * 60) % 10 === 0) draw(); log.push(JSON.stringify([seed, S.foes.map(e => [e.x, e.y, e.hp]), S.wrecks.map(w => w.bits.map(p => [p.x, p.y, p.z]))])); }); return log; };
  { const a = story(true), b = story(false); check('켜고 꺼도 규칙이 같음', a.every((v, i) => v === b[i])); } STAGES.remains = true; Math.random = real;
}
