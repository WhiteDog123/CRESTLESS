// 충격파와 열기(heat 단계): 규칙은 그대로이고, 끄면 옛 그림이고, 도트가 어긋나지 않고, 적의 탄과 화면 표시와 창은 일그러지지 않고, 화면의 빠르기와 상관없이 같은 때 같은 모습이고, 다 끝나면 흔적이 없는지
import { bangs } from '../src/fx/bang.js';
import { comb, listHaze, pushing } from '../src/fx/heat.js';
import { blind, kit, F, near } from './_kit.js';
export default function (G) {
  const { S, STAGES, DATA, LAYERS, cv, step, draw, check, note, hitFoe, ATTACK } = G, { calm, boss } = kit(G), D = DATA.look.heat, g = cv.getContext('2d'), real = Math.random;
  let used = 0; const plain = () => { used = 0; let s = 7; Math.random = () => { used++; s = s * 16807 % 2147483647; return s / 2147483647; }; };
  const go = (t, dt = F, f) => { for (let i = 0; i < Math.round(t / dt); i++) { S.inv = 9; step(dt); f && f(); } };
  /* 화면은 같은 순간에 켜고 끈 것만 견줌. 흔들림은 끔 */
  const look = on => { STAGES.heat = on; S.shake = 0; const r = Math.random; Math.random = () => 0.5; const q = LAYERS.depth.grass; draw(); draw(); LAYERS.depth.grass = q; Math.random = r; return new Uint32Array(g.getImageData(0, 0, cv.width, cv.height).data.buffer); };
  const W = () => cv.width, far = (a, b, ok = () => true) => { let n = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i] && ok(i % W(), i / W() | 0)) n++; return n; };
  const stage = () => { S.t = 100; calm({ hold: true, foes: [], x: 910, y: 850 }); S.fireA = S.parryA = S.shoveA = S.healA = -9; S.fx = S.x; S.fy = S.y; S.mx = 480; S.my = 120; go(0.5); };
  const foe = (kind, x, y, o = {}) => { G.spawn(kind); const e = S.foes.at(-1); Object.assign(e, { x, y, drop: 0, cd: 99, hp: 1 }, o); return e; };
  const blow = (kind, x, y, how = ATTACK.saber) => { const e = foe(kind, x, y); hitFoe(e, 9, 0.3, 40, how); return e; }, until = (f, dt = F) => { for (let t = 0; t < 6 && !f(); t += dt) { S.inv = 9; step(dt); } };
  plain(); STAGES.hud = STAGES.sharp = true; STAGES.glare = false; /* 번짐은 부드러워 도트를 볼 수 없음 */

  /* 고리 */
  stage(); blow('charge', 1010, 760, ATTACK.ram); until(() => bangs.length); check('터진 자리를 적음', bangs.length === 1 && bangs[0].grade === 1 && near(bangs[0].x, bangs[0].w.x), JSON.stringify([bangs.length, bangs[0] && bangs[0].grade]));
  until(() => pushing()[0].t > 0.12); const o = pushing()[0]; S.shots.push({ x: o.x + 100, y: o.y + 60, vx: 0, vy: 0, mine: false, from: 'shoot', dmg: 1 });
  const on = look(true), off = look(false), seen = far(on, off); check('고리가 화면을 밂', seen > 3000, seen);
  const n = Math.round(W() / 680); let crooked = 0; if (W() % 680 === 0) for (let y = 0; y < cv.height; y += n) for (let x = 0; x < W(); x += n) { const i = y * W() + x; if (on[i] === off[i]) continue; for (let k = 1; k < n; k++) if (on[i] !== on[i + k] && off[i] === off[i + k] || on[i] !== on[i + k * W()] && off[i] === off[i + k * W()]) { crooked++; break; } }
  note(`화면 ${W()}×${cv.height}, 도트 ${n}`); check('도트가 어긋나지 않음', crooked < seen / n / n * 0.02, crooked);
  const b = S.shots.at(-1), X = (b.x - S.cx) * n, Y = (b.y * 0.6 - 20 - S.cy) * n; const { push } = LAYERS.air; LAYERS.air.push = () => {}; const bare = look(true); LAYERS.air.push = push; /* 고리만 뺀 그림 */ const hit = far(on, bare, (x, y) => Math.abs(x - X) < 10 * n && Math.abs(y - Y) < 10 * n); check('적의 탄은 그대로', hit === 0, hit);
  const cur = far(on, bare, (x, y) => Math.abs(x - S.mx * n) < 5 * n && Math.abs(y - S.my * n) < n); check('커서는 그대로', cur === 0, cur); S.shots = [];

  /* 풀과 자갈, 아지랑이, 끝 */
  const bend = Array.from({ length: 60 }, (_, i) => comb({ x: o.x + 20 + i * 2, y: o.y })).filter(Boolean); check('풀이 바깥으로 누움', bend.some(v => v[0] > 4), JSON.stringify(bend[0])); check('자갈이 튐', o.stones && o.stones.length > 10, o.stones && o.stones.length);
  until(() => bangs[0].t > 1.3); const list = []; STAGES.heat = true; listHaze(list); check('잔해 위의 아지랑이', list.length === 1 && far(look(true), look(false)) > 100, list.length);
  until(() => bangs[0].t > 4.2, 1 / 30); until(() => !bangs.length, 1 / 30); go(3.2, 1 / 30); blind(G, () => { for (let i = 0; i < 60; i++) draw(); }); { const a = look(true), b = look(false), c = look(false); check('다 끝나면 흔적이 없음', !pushing().length && far(a, b) === 0, [pushing().length, far(a, b), far(b, c)].join()); }

  /* 셋이 함께면 고리도 셋 */
  stage(); for (const [x, y] of [[1010, 760], [830, 760], [1080, 860]]) blow('charge', x, y); until(() => pushing().length > 2); check('셋이 함께면 고리도 셋', pushing().length === 3, pushing().length);
  /* 겹친 고리는 서로의 안쪽에 그려지지 않음 */
  until(() => pushing()[2].t > 0.12); check('겹쳐도 그려짐', far(look(true), look(false)) > 3000);

  /* 패링: 값 하나로 켜고 끔 */
  for (const v of [true, false]) { D.parry = v; stage(); S.weapon = 2; S.parryT = 0.2; S.inv = 0; S.lastGuard = -9; G.takeHit(0, 9, 9, () => {}); S.stop = 0; go(0.05); check(`패링의 고리 ${v ? '켬' : '끔'}`, S.parryA > 0 && pushing().length === (v ? 1 : 0), pushing().length); } D.parry = true;

  /* 화면의 빠르기 */
  const at = dt => { plain(); stage(); blow('shoot', 1010, 760); until(() => pushing().length); const s = pushing()[0]; const t = s.t; go(0.2, dt); return s.t - t; }; for (const dt of [1 / 30, 1 / 144, 1 / 165]) { const v = at(dt); check(`1초에 ${Math.round(1 / dt)}번 그려도 같은 때`, near(v, 0.2, dt), v); }

  /* 규칙과 난수 */
  const play = v => { plain(); stage(); STAGES.heat = v; for (const [k, x, y, h] of [['charge', 1010, 760, ATTACK.ram], ['shoot', 830, 760, ATTACK.saber], ['shoot', 1080, 860, ATTACK.bullet || ATTACK.saber]]) blow(k, x, y, h); blind(G, () => go(1.2, F, draw)); return JSON.stringify([used, S.x, S.y, S.t, S.wrecks.map(w => [w.age, w.bits.map(p => [p.x, p.y, p.z])]), S.bits.length]); }; { const a = play(true), b = play(false), i = [...a].findIndex((v, i) => v !== b[i]); check('규칙과 난수가 같음', a === b, i + ' ' + a.slice(Math.max(0, i - 60), i + 60) + ' / ' + b.slice(Math.max(0, i - 60), i + 60)); }

  /* 보스의 최후: 정적 뒤에 고리가 돌고, 창은 일렁이지 않음 */
  plain(); S.hold = false; const e = boss(2, { state: 'rest', t: 9, hp: 1 }); hitFoe(e, 50, 0, 0, ATTACK.saber); until(() => bangs.length); S.hold = true; const big = bangs[0]; check('정적 동안에는 고리가 없음', big.grade === 2 && big.t < 0 && pushing()[0].t < 0, big.t); until(() => big.t > 0.12); check('보스의 고리', far(look(true), look(false)) > 3000);
  until(() => big.t > 2); S.spear.x = big.x + 20; S.spear.y = big.y - 40; const all = []; STAGES.heat = true; listHaze(all); check('창은 아지랑이보다 앞에', all.length === 1 && all[0][0] < S.spear.y, all.length && all[0][0] - S.spear.y);
  Math.random = real;
}
