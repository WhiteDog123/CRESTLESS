import { DATA, H, K, W, g } from '../core/config.js';
import { b, smooth, snap } from '../art/sprite.js';
import { LitBuffer } from '../art/raster.js';
import { bone, put } from '../art/shapes.js';
import { scar } from '../art/wounds.js';
import { STAGES } from '../core/stages.js';
import { S } from '../core/state.js';
import { clamp } from '../core/space.js';
import { B, BACK, BANG, BURST, CX, FIRE, GY, LIGHT, N, ONE, TWO, lockOf, model, pane2, seg, spearBuf, tilt, wait } from './core.js';
import { reel, woundsOf } from '../fx/impact.js';
import { white } from '../fx/rifle.js';
import { bend } from '../fx/weight.js';
import { dot, line, snapTo, toss } from '../view/brush.js';
const { min, cos, sin, abs, floor, max, PI } = Math;

const AT = { n: N, cx: CX, gy: GY };
export const buf = LitBuffer(N, N), wide = LitBuffer(W, H);
export function drawSpear(list) {
  const o = S.spear, u = min(1, o.t / 1.35), h = 60 * (1 - u) + 4 * 205 * u * (1 - u);
  if (!o.img || !o.set) {
    const M = (y, i) => b('N', 0, 0, y, 19 - i * 4, 13 - i * 2, 5); o.img = o.img || pane2(260, 260); o.sh = o.sh || pane2(260, 260);
    spearBuf.clear(o); spearBuf.add(put([bone('O', [0, 0, 0], [0, 0, 118], 17, 0.08, 10), bone('N', [0, -3, 4], [0, -3, 104], 12, 0.13, 7), M(22, 0), M(46, 1), M(70, 2), b(o.t < 2.2 ? 'J' : 'N', 0, 0, -3, 15, 11, 8)], { o: [0, 0, 96], r: [0, -168 - 720 * (1 - u), 0] }), 130, 200 / K, 0);
    const [l, k] = spearBuf.finish(false); o.img.getContext('2d').putImageData(l, 0, 0); o.sh.getContext('2d').putImageData(k, 0, 0); o.set = o.t > 2.3;
  }
  list.push([o.y, () => g.drawImage(o.img, snapTo(o.x - 130), snapTo(o.y * K - 200 - h))]); if (u >= 1) g.drawImage(o.sh, snapTo(o.x - 130), snapTo(o.y * K - 200));
}
export function look(e) { /* 자세를 부드럽게 이어 붙여 그림 */
  const v = e.v, dt = clamp(S.t - (v.t || S.t), 0, 0.05), near = (k, to, r) => { v[k] += (to - v[k]) * (1 - Math.exp(-r * dt)); }; v.t = S.t;
  const st = e.stun > 0 ? 'stun' : e.state, d = v.x === undefined ? 0 : (e.x - v.x) * cos(e.face) + (e.y - v.y) * sin(e.face); v.x = e.x; v.y = e.y;
  const T = { shut: 0, open: 0, tilt: 0, lean: 0, spin: 0, on: 1 }; let hop = 0, tip = 0, bank = 0;
  if (st === 'aim') { T.shut = 1; T.lean = 11; T.spin = 1500; T.on = 2; v.roll -= 900 * dt; }
  if (st === 'rush') { T.shut = 1; T.lean = -4; T.spin = e.last ? 2400 : 1700; T.on = 2; hop = abs(sin(S.t * 30)) * 1.6; }
  if (st === 'back') { T.lean = 8; T.spin = 0; T.on = 2; }
  if (st === 'still') { T.lean = 0; T.spin = 0; T.on = 2; v.spin = 0; }
  if (st === 'rest') T.lean = 6 * clamp(e.t, 0, 1);
  if (st === 'heat') { T.lean = -5; T.spin = 60; T.on = floor(S.t * 5) % 2 ? 1 : 0; }
  if (st === 'shoot') { T.open = e.age < 0.4 + FIRE.time ? 1 : 0; T.on = 2; T.spin = 0; v.spin = 0; bank = 1.5 * sin(S.t * 3); }
  if (st === 'stun') { const q = S.t - v.fall; tip = 80 * smooth(q / 0.3) * smooth(e.stun / 0.35) + 6 * sin(q * 24) * Math.exp(-q * 5); T.on = e.stun < 0.35 ? 1 : 0; T.spin = 0; }
  if (st === 'molt') { const q = e.age; T.tilt = q < BURST - 0.1 ? -13 : 0; T.on = q < BURST - 0.35 ? 0 : 2; T.spin = q < BURST - 0.35 ? 0 : 2000; if (q < BURST - 0.35) v.spin = min(v.spin, 0); }
  if (st === 'die') { const q = e.age; v.spin = 1500 * Math.exp(-q * 1.7) * (q < 2 ? 1 : 0); T.spin = v.spin; T.tilt = q < 1.45 ? 0 : -19; T.on = q < 1.3 ? 2 : q < 2.1 ? floor(q * 9) % 3 ? 1 : 0 : q > LIGHT ? 2 : 0; }
  near('shut', T.shut, 16); near('open', T.open, 13); near('tilt', T.tilt, st === 'molt' && e.age > BURST - 0.15 ? 22 : 9); near('lean', T.lean, 14); near('spin', T.spin, 7); near('tip', tip, 40);
  let rage = null;
  if (e.phase === 2) { /* 광폭화: 식으면 검은 몸에 잔불, 겨누면 달아오르고, 돌진하면 온몸이 타오름 */
    const go2 = st === 'rush', calm2 = st === 'still' || st === 'stun' || st === 'die', n = floor(S.t * 9), j = k => toss(n, k) - 0.5, blaze = st === 'aim' || go2 || st === 'still' && e.t < 0.15 || st === 'molt' && e.age < BACK || st === 'die' && e.age > LIGHT;
    near('heat', blaze ? 1 : 0, blaze ? st === 'die' ? 3 : 18 : st === 'heat' ? 1.1 : 3.5);
    if (!['aim', 'rush', 'molt', 'die'].includes(st)) { T.spin = 0; v.spin *= Math.exp(-6 * dt); } T.on = st === 'stun' ? 1 : 2;
    if (go2) { bank = 5 * sin(S.t * 23); hop = 8 * max(0, sin(S.t * 20)); } else if (!calm2) bank = 6 * j(2);
    rage = { rage: 1, heat: v.heat + (!calm2 && !blaze && toss(n, 7) > 0.86 ? 0.5 : 0), beat: go2 ? 0.6 + 0.4 * sin(S.t * 26) : 0.5 + 0.5 * sin(S.t * (v.heat > 0.4 ? 5 : 2.6)), wob: calm2 ? 0.4 : go2 ? sin(S.t * 31) : j(1) * 1.4, jerk: go2 ? 3 * sin(S.t * 37) : calm2 ? 0 : 7 * j(3) }; v.beat = rage.beat;
  }
  v.drill = (v.drill + v.spin * dt) % 360; v.roll = (v.roll - d / 36 * 57.3) % 360; if (v.open < 0.01) v.open = 0;
  const fire = S.t - e.shotAt < 0.09 ? v.fire : 0;
  const [lean, side] = reel(e), hurt = woundsOf(e), parts = bend(tilt(model({ shut: v.shut, open: v.open, lean: v.lean + (rage ? rage.jerk : 0) + lean, drill: v.drill, roll: v.roll, tip: v.tip + side, bank, hop, on: T.on, fire, bare: e.phase === 2, ...rage }), v.tilt, -40), e), yaw = e.face - PI / 2;
  buf.clear(e); buf.add(parts, CX, GY / K, yaw);
  const [l, k] = buf.finish(white(e)); e.look = e.look || { img: [pane2(N, N), pane2(N, N)] }; e.look.img[0].getContext('2d').putImageData(l, 0, 0); e.look.img[1].getContext('2d').putImageData(k, 0, 0);
  e.look.bare = null; if (!hurt) return; if (st === 'die') { const c = e.look.bare = e.look.clean || (e.look.clean = pane2(N, N)); c.getContext('2d').putImageData(l, 0, 0); } /* 터질 때 조각은 상처를 뺀 윤곽으로 나눔 */
  scar(e.look.img[0].getContext('2d'), buf.raster, parts, yaw, AT, hurt.list, hurt.look, parts.find(p => p.core));
}
export const at = (img, e) => g.drawImage(img, snapTo(e.x - CX), snapTo(e.y * K - GY));
/* 돌진 예고의 값. 마지막 한 방(still)은 길고 넓음 */
const { bossNear: near, bossFan: fan } = DATA.look.lane;
export function beam(e) {
  const big = e.state === 'still';
  return { on: big || e.state === 'aim', t: e.t, wait: big ? TWO.still : wait(e, e.n), lock: lockOf(e), length: big ? 1300 : min((e.phase === 1 ? ONE : TWO).length, e.far || 1e9), half: big ? 34 : 27, near, fan, yard: true };
}
export function lane(e) { /* 옛 돌진 예고. 새것은 fx/lane.js */
  const o = beam(e); if (STAGES.lane || e.stun > 0 || !o.on) return;
  const L = o.length, p = 1 - e.t / o.wait, c = cos(e.face), s = sin(e.face), w = o.half;
  for (const [len, col] of [[L, 'rgba(240,149,149,.22)'], [L * p, 'rgba(240,149,149,.4)']]) { g.fillStyle = col; g.beginPath(); g.moveTo(e.x - s * w, (e.y + c * w) * K); g.lineTo(e.x - s * w + c * len, (e.y + c * w + s * len) * K); g.lineTo(e.x + s * w + c * len, (e.y - c * w + s * len) * K); g.lineTo(e.x + s * w, (e.y - c * w) * K); g.fill(); }
}
export function drawBoss(e) {
  at(e.look.img[0], e);
  if (e.phase === 2 && e.v.heat < 0.4 && ['back', 'heat', 'molt', 'rest'].includes(e.state) && !(e.stun > 0)) for (let i = 0; i < 4; i++) { /* 식은 몸에서 튀는 전기 */
    const n = floor(S.t * 14 + i * 0.37), c = cos(e.face), s = sin(e.face), u = (toss(n, i + 2) - 0.35) * 130, q = (toss(n, i + 3) - 0.5) * 30; if (toss(n, i) > 0.6) continue;
    let x = e.x + c * u - s * q, y = (e.y + s * u + c * q) * K - 32 - 40 * toss(n, i + 4);
    for (let j = 0; j < 11; j++) { const X = x + (toss(n + j, i + 5) - 0.5) * 17, Y = y + (toss(n + j, i + 6) - 0.5) * 15; line(x, y, X, Y, '#ffb27a', 3); line(x, y, X, Y, '#ffffff', 1.2); x = X; y = Y; }
  }
  if (e.state !== 'die' || e.age < LIGHT) return;
  const k = seg(e.age, LIGHT, BANG - LIGHT - 0.1), x = e.x + cos(e.face) * 34, y = (e.y + sin(e.face) * 34) * K - 50;
  for (let i = 0; i < 12; i++) { if (toss(i, 6) > k * 1.05) continue; const w = i * 0.5236 + 0.3, r = (70 + 100 * toss(i, 5)) * k, s = 0.05 + 0.05 * toss(i, 7); g.globalAlpha = 0.85; g.fillStyle = i % 2 ? '#fff0dc' : '#ffd3ae'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + cos(w - s) * r, y + sin(w - s) * r); g.lineTo(x + cos(w + s) * r, y + sin(w + s) * r); g.fill(); g.globalAlpha = 1; }
  dot(x, y, 30 * k + 6, '#ffffff');
}
export const plates = [];
export function plate(i) { if (!plates[i]) { const w = 22 + i % 3 * 5, h = 15 + i % 2 * 6, img = pane2(w, h), glow = pane2(w, h), a = img.getContext('2d'), q = glow.getContext('2d'); a.fillStyle = '#15161f'; a.fillRect(0, 0, w, h); a.fillStyle = i % 2 ? '#d85a30' : '#f29a72'; a.fillRect(2, 2, w - 4, h - 4); a.fillStyle = '#a5471f'; a.fillRect(2, h - 5, w - 4, 3); q.fillStyle = '#ffe2c4'; q.fillRect(0, 0, w, 3); plates[i] = { img, glow, w, h }; } return plates[i]; }
/* 체력바: 장갑 다섯 장과 속의 핵 다섯 장. 다 닳은 장은 깨져 떨어짐 */
export function bar() {
  const e = S.foes.find(o => o.kind === 'boss'); if (!e || e.born < 0) return;
  const per = B.hp / 10, w = 34, x0 = W / 2 - 5 * w - 8, y = 16 - 44 * (1 - snap(seg(S.t, e.born, 0.4))), rage = e.phase === 2, shook = S.t - (e.hitAt || -9) < 0.1 ? 2 : 0;
  const slab = (x, y, w, h, col, top) => { g.fillStyle = '#15161f'; g.beginPath(); g.moveTo(x + 6, y - 2); g.lineTo(x + w + 8, y - 2); g.lineTo(x + w + 1, y + h + 2); g.lineTo(x - 3, y + h + 2); g.fill(); g.fillStyle = col; g.beginPath(); g.moveTo(x + 7, y); g.lineTo(x + w + 5, y); g.lineTo(x + w - 1, y + h); g.lineTo(x, y + h); g.fill(); g.fillStyle = top; g.fillRect(x + 7, y, w - 3, 4); };
  const X = i => x0 + i * w + (i < 5 ? 0 : 14);
  for (let i = 0; i < 10; i++) {
    const core = i < 5, x = X(i), left = clamp((e.hp - i * per) / per, 0, 1); slab(x, y, w - 8, 20, '#3a3f28', '#33381f'); if (!left) continue;
    const beat = rage && sin(S.t * 9) > 0; slab(x, y + shook, w - 8, 20, core ? rage ? beat ? '#ffd3ae' : '#ff9a5c' : '#8a3d20' : '#d85a30', core ? rage ? '#ffffff' : '#a5471f' : '#f29a72');
    for (let k = 0; k < Math.ceil((1 - left) * 4 - 0.01); k++) { const u = x + 8 + k * 6; line(u + 4, y + shook, u, y + 10 + shook, '#15161f', 2); line(u, y + 10 + shook, u + 4, y + 20 + shook, '#15161f', 2); }
  }
  for (let i = 0; i < 10; i++) { const a = S.t - e.fell[i]; if (e.fell[i] < 0 || a > 0.9) continue; g.save(); g.translate(X(i) + 13 + (toss(i, 1) - 0.5) * 80 * a, y + 10 - 50 * a + 330 * a * a); g.rotate((toss(i, 2) - 0.5) * 16 * a); g.globalAlpha = min(1, (0.9 - a) * 4); slab(-13, -10, w - 8, 20, a < 0.06 ? '#ffffff' : i < 5 ? '#ff9a5c' : '#d85a30', '#f29a72'); g.restore(); }
}
