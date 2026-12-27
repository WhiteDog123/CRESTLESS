// 아래 띠 대신 싸움 속에 두는 표시(STAGES.hud): 보이는 높이와 조준, 체력 호가 나오고 사라지는 때, 재장전 박자
import { kit, F, near } from './_kit.js';
import * as Config from '../src/core/config.js';
import { vent } from '../src/art/hero-model.js';
import { aim, inView } from '../src/core/space.js';
import { peek } from '../src/view/hud.js';
export default function (G) {
  const { S, P, STAGES, LAYERS, Hero, cv, step, draw, check, takeHit, MH } = G, { run, calm, key, mouse, foe } = kit(G), g = cv.getContext('2d'), { H, K, W, Z } = Config;
  const dots = () => new Uint32Array(g.getImageData(0, 0, cv.width, cv.height).data.buffer), far = (a, b) => { let n = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) n++; return n; };
  const look = () => { S.shake = 0; const t = S.t; draw(); draw(); S.t = t; return dots(); }, spot = (x, y) => { const b = cv.getBoundingClientRect(); window.dispatchEvent(new MouseEvent('mousemove', { clientX: b.left + x * b.width / W, clientY: b.top + y * b.height / H })); };
  const ready = o => { calm({ hold: true, foes: [], ...o }); S.shots = []; run(0.1); };

  const light = STAGES.light; STAGES.light = false; /* 구름 그늘은 그릴 때마다 서서히 바뀌어 견줄 수 없음 */

  /* 높이: 켜고 끄면 함께 바뀌고, 카메라가 맵 밖을 비추지 않음 */
  for (const [on, h] of [[false, H - 44], [true, H], [false, H - 44], [true, H]]) {
    STAGES.hud = on; draw(); check(`${on ? '켜면' : '끄면'} 보이는 높이`, Config.VH === h, Config.VH); ready(); run(1.5, () => { S.mx = W / 2; S.my = h / 2; }); check(`${h}: 기사가 가운데`, near(S.y * K - Z - S.cy, h / 2, 0.5), S.y * K - Z - S.cy);
    S.y = MH - 60; S.fy = S.y; run(1); check(`${h}: 맵 아래 끝`, S.cy <= MH * K - h + 0.01 && S.cy > MH * K - h - 60, S.cy); ready();
    check(`${h}: 화면 안의 판정`, inView({ x: S.cx + 300, y: (S.cy + h - 7) / K }) && !inView({ x: S.cx + 300, y: (S.cy + h - 5) / K }));
  }
  /* 조준: 커서가 가리킨 곳과 총알이 지나는 곳이 같음. 옛 띠의 자리도 */
  for (const on of [true, false]) for (const [x, y] of [[60, 40], [500, 120], [611, 330], ...(on ? [[340, 380], [90, 396]] : [])]) {
    STAGES.hud = on; ready(); S.rmb = true; run(1.6, () => spot(x, y)); check(`${on} 커서 자리 ${x},${y}`, near(S.mx, x, 1) && near(S.my, y, 1), [S.mx, S.my]);
    const a = aim(); check(`${on} 조준 자리 ${x},${y}`, near(a.x - S.cx, S.mx, 0.01) && near(a.y * K - Z - S.cy, S.my, 0.01)); S.lmb = 0.1; S.fireCd = 0; step(F); const b = S.beams[0]; check(`${on} 쏨 ${x},${y}`, !!b); if (!b) continue;
    const d = Math.atan2(b.y2 - S.y, b.x2 - S.x) - Math.atan2(a.y - S.y, a.x - S.x), off = Math.abs(Math.sin(d)) * Math.hypot(a.x - S.x, a.y - S.y); check(`${on} 다 모은 한 발이 커서로 감 ${x},${y}`, b.crit && off < 2, b.crit + ' ' + off.toFixed(2)); S.rmb = false;
  }

  /* 그림: 켜고 끄면 곧바로 바뀌고 되돌아옴 */
  ready(); STAGES.hud = false; const old = look(); STAGES.hud = true; const now = look(); check('켜면 그림이 달라짐', far(old, now) > 500, far(old, now)); STAGES.hud = false; check('끄면 되돌아옴', far(old, look()) === 0, far(old, look())); STAGES.hud = true;
  const arc = () => { const a = LAYERS.air.vital, m = look(); LAYERS.air.vital = () => {}; const n = far(m, look()); LAYERS.air.vital = a; return n; };

  /* 체력 호: 맞은 순간에만, 마지막으로 맞은 뒤 1.5초 */
  const hit = (dmg = 12, then) => { S.inv = S.dash = 0; S.shots = []; return takeHit(S.face, dmg, 9, then); }, gone = () => run(4, () => peek().arc.left > 0);
  ready(); run(0.2); check('평소에는 없음', arc() === 0); S.hp = 20; STAGES.hud = true; run(3); ready(); S.hp = 20; run(3); check('체력이 낮아도 저절로 나오지 않음', arc() === 0 && peek().arc.left <= 0);
  ready(); hit(); S.stop = 0; step(F); check('맞으면 나타남', arc() > 60, arc()); { const a = peek().arc; check('깎인 만큼 붉음', near(a.at, 88) && near(a.red, 100), JSON.stringify(a)); } const t = gone(); check('1.5초 뒤 사라짐', near(t, 1.5), t); check('사라진 뒤 흔적 없음', arc() === 0);
  { let last = 101, up = false; ready(); hit(25); S.stop = 0; run(1.4, () => { const r = peek().arc.red; if (r > last + 1e-6) up = true; last = r; }); check('붉은 자리는 줄기만 하고 끝까지 줄어듦', !up && near(last, 75), last); }
  ready(); hit(); run(1); hit(); S.stop = 0; const more = gone(); check('이어서 맞으면 그때부터 다시', near(more, 1.5), more);
  ready({ weapon: 2 }); S.guard = true; key('Digit2'); mouse(2, true); run(0.5); const was = S.hp, how = hit(20); check('막아도 나타남', how === 'hit' && near(was - S.hp, 17) && (S.stop = 0, step(F), peek().arc.left > 0), how + ' ' + S.hp); mouse(2, false); gone();
  ready({ weapon: 2 }); S.hp = 100; S.inv = 0; hit(25, () => {}); S.stop = 0; run(0.05); check('늦은 패링 전', near(S.hp, 75) && peek().arc.left > 0, S.hp); mouse(2, true); mouse(2, false); check('늦은 패링으로 되돌아옴', S.hp === 100, S.hp); S.stop = 0; run(0.35); check('호도 도로 참', near(peek().arc.at, 100) && peek().arc.left > 0, peek().arc.at); const back = gone(); check('되돌아온 뒤 사라짐', back < 1.5 && peek().arc.left <= 0, back);
  ready(); S.hp = 40; run(0.1); gone(); S.healFrom = 1; S.healA = S.t; S.hp = 90; run(0.2); check('웨이브 사이의 회복에는 나오지 않음', peek().arc.left <= 0); hit(); step(F); calm(); check('다시 시작하면 지워짐', peek().arc.left <= 0);
  ready(); S.hp = 5; hit(25); S.stop = 0; run(0.2); check('쓰러지면 없음', S.dead === 1 && arc() === 0); calm();

  /* 재장전: 옆판이 처음부터 끝까지 재장전과 같은 박자로 움직이고, 총구의 자리를 바꾸지 않음 */
  ready({ ammo: 0 }); draw(); check('평소에는 옆판이 없음', vent.at === null); const m0 = Hero.muzzle(S, false); key('KeyR'); let time = 0, prev = -1, even = true; const lamp = [];
  run(3, () => { draw(); if (!S.reload) return false; time += F; const p = vent.at; if (!(p > prev)) even = false; prev = p; for (let i = lamp.length; p * 3 >= i + 1 && i < 3; i++) lamp.push(time); });
  check('재장전 시간은 그대로', near(time, P.reload, 0.04), time); check('옆판이 고르게 나아감', even && prev > 0.95, prev); check('등이 같은 간격으로 켜짐', near(lamp[0], P.reload / 3, 0.04) && near(lamp[1], P.reload * 2 / 3, 0.04), lamp); check('다 차면 닫힘', vent.at === null && S.ammo === 3); check('총구의 자리', Hero.muzzle(S, false).every((v, i) => near(v, m0[i], 1e-6)));
  S.ammo = 0; key('KeyR'); run(0.5); draw(); STAGES.hud = false; draw(); check('끄면 옆판도 없음', vent.at === null); STAGES.hud = true;

  /* 피격의 붉은 가장자리가 화면 끝까지 */
  if (STAGES.hit) for (const [on, y] of [[true, H - 2], [false, H - 46]]) { STAGES.hud = on; ready(); S.face = 0; S.inv = 0; takeHit(Math.PI / 2, 25, 9); S.stop = 0; const f = LAYERS.screen.hurt, a = (draw(), dots()); LAYERS.screen.hurt = () => {}; draw(); const b = dots(); LAYERS.screen.hurt = f; const d = cv.width / W, row = Math.floor(y * d) * cv.width; let n = 0; for (let i = 0; i < cv.width; i++) if (a[row + i] !== b[row + i]) n++; check(`${on} 아래 가장자리의 붉은 점`, n > 20, n); }
  STAGES.hud = true; STAGES.light = light; calm(); S.hold = false; S.keys.clear();
}
