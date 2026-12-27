// 무너지는 폐허(fx/crumble.js, view/broken.js): 보스와 래밍만 무너뜨리고, 길을 막는 자리는 그대로이며, 끄거나 다시 시작하면 한 점도 다르지 않게 되돌아오는지
import { ruined } from '../src/fx/crumble.js';
import { RUINS } from '../src/view/broken.js';
import { land } from '../src/view/land.js';
import { ROCKS } from '../src/core/state.js';
import { blind, kit } from './_kit.js';
export default function (G) {
  const { S, STAGES, cv, step, draw, check } = G, { run, calm, boss } = kit(G), g = cv.getContext('2d'), real = Math.random; let seed = 1;
  Math.random = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const look = () => { S.on = true; S.shake = 0; const f = S.t, s = seed; draw(); draw(); S.t = f; seed = s; return new Uint32Array(g.getImageData(0, 0, cv.width, cv.height).data.buffer); }, far = (a, b) => a.reduce((n, v, i) => n + (v !== b[i] ? 1 : 0), 0);
  const box = (a, b) => { const o = [1e9, 1e9, 0, 0, 0]; a.forEach((v, i) => { if (v === b[i]) return; const x = i % cv.width, y = Math.floor(i / cv.width); o[0] = Math.min(o[0], x); o[1] = Math.min(o[1], y); o[2] = Math.max(o[2], x); o[3] = Math.max(o[3], y); o[4]++; }); return o.join(' '); }; /* 달라진 네모와 점의 수 */
  const rocks = JSON.stringify(ROCKS), [WX, WY] = RUINS[7].m.at, still = () => { S.hp = 100; S.inv = 9; };
  const place = (x, y) => { S.keys.clear(); S.hold = true; S.foes = []; S.shots = []; S.wrecks = []; Object.assign(S, { x, y, fx: x, fy: y, vx: 0, vy: 0, boost: false, dash: 0 }); }, settle = () => blind(G, () => { for (let i = 0; i < 80; i++) draw(); });
  const rush = (x, y, face) => { S.hold = false; const e = boss(1); place(1560, 1130); S.foes = [e]; Object.assign(e, { x, y, face, state: 'rush', age: 0, left: 500, ran: 0, shots: 9, hit: true, t: 9 }); run(1, still); S.foes = []; };
  const view = () => { place(WX - 40, WY + 110); S.cx = WX - 340; S.cy = WY * 0.6 - 200; S.bits = []; S.marks = []; };

  for (const depth of [true, false]) {
    const t = depth ? '' : ' (옛 배경)'; STAGES.depth = depth; G.restart(0); calm(); run(0.3); view(); settle(); const T0 = S.t, whole = look();
    rush(WX - 330, WY - 50, 0.1); check('보스가 들이받으면 무너짐' + t, RUINS[7].broken && ruined().broken === 1, JSON.stringify(ruined())); check('돌이 날아감' + t, ruined().flying > 0); draw(); run(3, still); check('모두 떨어져 흩어짐' + t, ruined().flying === 0 && ruined().shards > 0, JSON.stringify(ruined()));
    check('막는 자리는 그대로' + t, JSON.stringify(ROCKS) === rocks); run(9, still); view(); settle(); const on = look(); check('벽의 그늘이 걷힘' + t, land().mask !== land().base && !!land().patch); STAGES.crumble = false; settle(); const off = look(); check('켜면 보임' + t, far(on, off) > 400, far(on, off));
    check('끄면 처음의 그늘과 높이' + t, land().mask === land().base && !land().patch && RUINS.every(r => r.q.tall === r.stood)); STAGES.crumble = true; settle(); check('다시 켜면 부서진 그대로' + t, far(on, look()) === 0, box(on, look())); STAGES.crumble = false; settle(); check('끄면 곧바로 옛 그림' + t, far(off, look()) === 0); STAGES.crumble = true;
    STAGES.depth = !depth; settle(); STAGES.depth = depth; settle(); check('배경의 깊이를 바꿨다 돌아와도 같음' + t, far(on, look()) === 0, box(on, look()));
    G.restart(0); check('다시 시작하면 처음의 뜰' + t, ruined().broken === 0 && ruined().shards === 0); calm(); view(); S.bits = []; settle(); const again = look(); STAGES.crumble = false; settle(); check('처음과 한 점도 다르지 않음' + t, far(again, look()) === 0, far(again, look())); STAGES.crumble = true;
  }
  STAGES.depth = true;
  /* 돌격기와 폭발은 부스러기만 */
  G.restart(0); calm(); place(1560, 1200); G.spawn('charge'); { const e = S.foes[0]; Object.assign(e, { x: WX - 150, y: WY - 20, drop: 0, state: 'rush', t: 1, face: 0.1, hp: 1 }); run(0.6, still); G.hitFoe(e, 9, 0, 100, 'impact'); run(0.5, still); } check('돌격기와 폭발에는 무너지지 않음', ruined().broken === 0 && ruined().marks === 0, JSON.stringify(ruined()));
  /* 래밍: 기둥은 밑동만 남음 */
  { const r = RUINS.find(o => o.t === 'column' && Math.abs(o.m.at[0] - 1180) < 40); G.restart(0); calm(); const [x, y] = r.m.at; place(x - 420, y + 4); S.weapon = 1; S.keys.add('KeyD'); G.dash(); S.keys.add('Space'); run(1.4, () => { S.hp = 100; if (S.x > x) S.keys.clear(); }); check('래밍에 기둥이 무너짐', r.broken && r.cut[0] === 1, S.x + ' ' + JSON.stringify(ruined())); S.keys.clear(); }
  /* 쓰러진 기둥과 거대 기계는 금만 */
  { const r = RUINS.find(o => o.t === 'log'), [x, y] = r.m.at; G.restart(0); rush(x - 330, y, 0); check('쓰러진 기둥은 금만 감', !r.broken && r.marks.length > 0, JSON.stringify(ruined())); settle(); }
  /* 쓰러진 뒤 다시 시작하면 처음의 뜰 */
  rush(WX - 330, WY - 50, 0.1); S.inv = S.dash = 0; S.hp = 1; G.takeHit(0, 999, 0); run(1); G.restart(S.wave); check('쓰러진 뒤에도 처음의 뜰', ruined().broken === 0 && ruined().marks === 0);
  /* 보스전의 규칙과 난수 */
  blind(G); const story = on => { STAGES.crumble = on; S.hold = false; seed = 9; const e = boss(2); S.t = 100; e.x = WX - 300; e.y = WY; S.x = WX + 170; S.y = WY + 20; const log = []; let n = 0; run(8, () => { still(); if (n++ % 10 === 0) { e.look = null; draw(); } log.push(JSON.stringify([seed, S.x, S.y, e.x, e.y, e.state, e.t, S.shots.length, S.shake, S.stop])); }); return [log, ruined().broken]; };
  { const [a, n] = story(true), [b] = story(false), i = a.findIndex((v, i) => v !== b[i]); check('켜고 꺼도 규칙이 같음', i < 0, i + ' ' + a[i] + ' / ' + b[i]); check('보스전에서 실제로 무너짐', n > 0, n); }
  STAGES.crumble = true; G.restart(0); Math.random = real;
}
