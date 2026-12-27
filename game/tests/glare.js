// 강한 빛(glare 단계): 과부하와 보스와 조준 사격에만 켜지고 패링에는 켜지지 않는지, 규칙은 그대로이고 끄면 옛 그림인지, 하얀 점과 적의 탄이 그대로인지, 엔딩의 창이 꽂히기 전에 사라지는지, heat 와의 네 조합
import { bangs } from '../src/fx/bang.js';
import { shining } from '../src/fx/glare.js';
import { blind, kit, F, near } from './_kit.js';
export default function (G) {
  const { S, STAGES, LAYERS, cv, step, draw, check, note, hitFoe, ATTACK } = G, { calm, boss } = kit(G), g = cv.getContext('2d'), real = Math.random;
  let used = 0; const plain = () => { used = 0; let s = 7; Math.random = () => { used++; s = s * 16807 % 2147483647; return s / 2147483647; }; };
  const go = (t, dt = F, f) => { for (let i = 0; i < Math.round(t / dt); i++) { S.inv = 9; step(dt); f && f(); } }, until = (f, dt = F) => { for (let t = 0; t < 6 && !f(); t += dt) { S.inv = 9; step(dt); } };
  const look = (glare, heat) => { STAGES.glare = glare; if (heat !== undefined) STAGES.heat = heat; S.shake = 0; const r = Math.random; Math.random = () => 0.5; draw(); draw(); Math.random = r; return new Uint32Array(g.getImageData(0, 0, cv.width, cv.height).data.buffer); };
  const settle = () => { const r = Math.random; Math.random = () => 0.5; S.shake = 0; blind(G, () => { for (let i = 0; i < 90; i++) draw(); }); Math.random = r; }; /* 조금씩 나누어 다시 칠하는 풀과 벽이 자리 잡게 함 */
  const W = () => cv.width, far = (a, b, ok = () => true) => { let n = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i] && ok(i % W(), i / W() | 0)) n++; return n; }, white = a => { let n = 0; for (const v of a) if ((v & 255) > 240 && (v >> 8 & 255) > 240 && (v >> 16 & 255) > 240) n++; return n; };
  const stage = () => { S.t = 100; calm({ hold: true, foes: [], x: 910, y: 850 }); S.fireA = S.parryA = S.shoveA = S.healA = -9; S.fx = S.x; S.fy = S.y; S.mx = 480; S.my = 120; go(0.5); };
  const blow = (kind, x, y, how) => { G.spawn(kind); const e = S.foes.at(-1); Object.assign(e, { x, y, drop: 0, cd: 99, hp: 1 }); hitFoe(e, 9, 0.3, 40, how); };
  plain(); STAGES.hud = STAGES.sharp = true;

  stage(); blow('charge', 1010, 760, ATTACK.saber); until(() => bangs.length); go(0.05); check('보통 폭발에는 켜지지 않음', !shining().length, shining().length);
  stage(); blow('charge', 1010, 760, ATTACK.ram); until(() => bangs.length); check('과부하에 켜짐', shining().length === 1); go(0.05); S.shots.push({ x: 1050, y: 800, vx: 0, vy: 0, mine: false, from: 'shoot', dmg: 1 });
  settle(); for (let i = 0; i < 3; i++) look(false, false); const none = look(false, false), P = [[true, false], [false, true], [true, true]].map(v => look(...v)), n = Math.round(W() / 680); check('번짐과 그림자가 보임', far(P[0], none) > 5000, far(P[0], none)); check('네 조합이 저마다 다름', far(P[1], none) > 100 && far(P[2], P[0]) > 100 && far(P[2], P[1]) > 5000); check('모두 끄면 되돌아옴', far(look(false, false), none) === 0);
  const a = white(none), b = white(P[0]); check('하얀 점이 거의 늘지 않음', b < a * 1.15 + 200, [a, b].join());
  /* 그림자는 땅의 도트에 맞음. 번짐은 부드러우므로 빼고 봄 */
  { const { bloom } = LAYERS.air; LAYERS.air.bloom = () => {}; const q = look(true, false); LAYERS.air.bloom = bloom; let bad = 0, all = 0; if (W() % 680 === 0) for (let y = 0; y < cv.height; y += n) for (let x = 0; x < W(); x += n) { const i = y * W() + x; if (q[i] === none[i]) continue; all++; for (let k = 1; k < n; k++) if (q[i] !== q[i + k] && none[i] === none[i + k]) { bad++; break; } } check('그림자의 도트가 어긋나지 않음', all > 500 && bad < all * 0.02, [all, bad].join()); const X = (S.mx) * n, Y = S.my * n; check('커서는 그대로', far(P[0], none, (x, y) => Math.abs(x - X) < n && Math.abs(y - Y) < n) === 0); }
  S.shots = []; go(0.6); settle(); check('반 초 뒤에는 사라짐', !shining().length && far(look(true, false), look(false, false)) === 0);
  /* 게임이 멈춘 동안에도 시간이 감 */
  stage(); blow('charge', 1010, 760, ATTACK.ram); until(() => shining().length); { const o = shining()[0], t = o.t; S.stop = 0.1; for (let i = 0; i < 3; i++) step(F); check('멈춘 동안에도 스러짐', near(o.t - t, 0.05, 0.002), o.t - t); }
  for (const dt of [1 / 30, 1 / 144]) { stage(); blow('charge', 1010, 760, ATTACK.ram); until(() => shining().length); const o = shining()[0], t = o.t; go(0.2, dt); check(`1초에 ${Math.round(1 / dt)}번 그려도 같은 때`, near(o.t - t, 0.2, dt), o.t - t); }

  /* 조준 사격에는 켜지고, 패링에는 켜지지 않음 */
  stage(); S.ammo = 3; S.weapon = 1; S.bloom = 0; S.rmb = true; go(0.6); S.bloom = 0; S.fireCd = 0; S.lmb = 0.1; go(0.05); check('조준 사격', S.fireCrit && shining().length === 1, shining().length); S.rmb = false;
  stage(); S.weapon = 2; S.parryT = 0.2; S.inv = 0; S.lastGuard = -9; G.takeHit(0, 9, 9, () => {}); S.stop = 0; go(0.05); check('패링에는 켜지지 않음', S.parryA > 0 && !shining().length);

  /* 규칙과 난수: heat 와의 네 조합 */
  const play = (glare, heat) => { plain(); stage(); Object.assign(STAGES, { glare, heat }); for (const [k, x, y, h] of [['charge', 1010, 760, ATTACK.ram], ['shoot', 830, 760, ATTACK.ram], ['shoot', 1080, 860, ATTACK.saber]]) blow(k, x, y, h); blind(G, () => go(1, F, draw)); return JSON.stringify([used, S.x, S.y, S.t, S.wrecks.map(w => [w.age, w.bits.map(p => [p.x, p.y, p.z])]), S.bits.length]); }, base = play(false, false); for (const v of [[true, false], [false, true], [true, true]]) check('규칙과 난수가 같음 ' + v, play(...v) === base);

  /* 보스의 최후: 정적 동안에는 어둡고, 창이 꽂히기(1.35초) 전에 사라짐 */
  plain(); S.hold = false; const e = boss(2, { state: 'rest', t: 9, hp: 1 }); hitFoe(e, 50, 0, 0, ATTACK.saber); until(() => bangs.length); S.hold = true; check('정적 동안에는 켜지지 않음', shining().length === 1 && shining()[0].t < 0 && far(look(true), look(false)) === 0); until(() => bangs[0].t > 0.1); check('보스의 빛', far(look(true), look(false)) > 5000); until(() => S.spear.t > 1.34); check('창이 꽂히기 전에 사라짐', !shining().length, shining().length); note(`화면 ${W()}, 도트 ${n}`);
  Math.random = real;
}
