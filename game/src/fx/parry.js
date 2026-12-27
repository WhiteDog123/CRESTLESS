/* 패링의 한순간. 멈춘 동안 닿은 점과 기사만 빼고 색이 빠지고, 풀리면 그 점에서부터 색이 돌아오며 힘이 뻗고 뒤의 땅이 쓸림
   규칙과 S 의 값은 건드리지 않음. 시계(clashClock)는 게임이 멈춘 동안에도 감. 수치는 data/look.js */
import { hash, noise } from '../art/shapes.js';
import { DATA, H, K, W, g } from '../core/config.js';
import { STAGES } from '../core/stages.js';
import { S } from '../core/state.js';
import { drawBody } from '../view/actors.js';
import { dash, into, out3, px } from './dots.js';
import { turning, waits } from './late.js';
import { clod, crack, from, puff, rnd } from './ground.js';
const { sin, cos, hypot, max, min, round, abs, atan2, exp, sqrt, PI } = Math, D = DATA.look.parry;
const W0 = '#ffffff', B1 = '#8fc8ff', B2 = '#4a94f0', G1 = '#ffd566', G2 = '#f2a72c', HIGH = 26, clashes = [], gusts = []; let count = 0;

/* (x, y)에서 ang 쪽의 공격을 튕겨 냄. 같은 순간에 여럿을 튕기면 하나로 봄 */
export function clash(x, y, ang) {
  const last = clashes[clashes.length - 1]; if (last && last.at === S.t) return;
  clashes.push({ x, y, a: ang, at: S.t, n: ++count, t: 0, free: -1 });
}
/* 멈춤이 풀리는 순간. 기사 뒤의 땅이 부채꼴로 쓸림 */
function release(o) {
  from('parry'); o.free = o.t; const back = o.a + PI; gusts.push({ x: S.x, y: S.y, a: back, t: 0 });
  for (let i = -2; i <= 2; i++) {
    const a = back + i * 0.27 + rnd(-0.06, 0.06), r0 = rnd(20, 38), r1 = r0 + rnd(46, 88) * (1 - abs(i) * 0.14); let p = null;
    for (let r = r0; r < r1; r += 5) { const w = (noise(r / 14, i + 20 + o.n) - 0.5) * 2.4, x = S.x + cos(a) * r - sin(a) * w, y = S.y + sin(a) * r + cos(a) * w; if (p) crack(p[0], p[1], x, y, 2.2 * (1 - (r - r0) / (r1 - r0)) + 0.6, D.crack, -1, -(r - r0) / 700); p = [x, y]; }
  }
  for (let i = 0; i < max(D.dust, D.dirt); i++) { const a = back + rnd(-0.7, 0.7), v = rnd(90, 210), c = cos(a), s = sin(a); if (i < D.dust) puff(S.x + c * 18, S.y + s * 18, 0, c * v, s * v, rnd(3, 10), rnd(3.5, 6.5), rnd(0.35, 0.65), 4); if (i < D.dirt) clod(S.x + c * 20, S.y + s * 20, c * v * 0.8, s * v * 0.8, rnd(80, 200), false, rnd(2, 4) | 0); }
}
export function clashClock(dt) {
  for (const o of clashes) { o.t += dt; if (o.free < 0 && S.stop <= 0) release(o); }
  while (clashes.length && clashes[0].t > 1.2) clashes.shift();
}
export function parryStep(dt) { for (const o of gusts) o.t += dt; while (gusts.length && gusts[0].t > 0.8) gusts.shift(); }
export function parryReset() { clashes.length = gusts.length = 0; }
const since = o => o.free < 0 ? -1 : o.t - o.free;
/* 멈춘 동안에는 화면이 떨지 않음. 흔들림은 풀린 뒤에 */
export const hushed = () => STAGES.parry && clashes.some(o => o.free < 0);

/* 뒤쪽 풀이 부채꼴로 눕는 물결: [눕힘, 밝기] */
export function sweep(q) {
  let b = 0, l = 0;
  for (const o of gusts) {
    const dx = q.x - o.x, dy = q.y - o.y, r = hypot(dx, dy); if (r > 170 || r < 14) continue; let e = atan2(dy, dx) - o.a; e = abs(e - round(e / 2 / PI) * 2 * PI); const s = o.t - r / 460; if (e > 0.95 || s < 0 || s > 0.5) continue;
    const v = sin(s / 0.5 * PI) * (1 - r / 170 * 0.55) * (1 - (e / 0.95) ** 3), c = cos(o.a); b += (abs(c) > 0.3 ? c > 0 ? 1 : -1 : dx >= 0 ? 1 : -1) * 9 * v; l += v * 0.45;
  }
  return b || l ? [b, l] : null;
}

/* ---------- 그리기: 모든 것의 맨 앞 ---------- */
/* 닿은 한 점에서 터지는 금빛 십자 */
function star(x, y, L, w) {
  for (const [a, k] of [[0, 1], [PI, 1], [PI / 2, 0.8], [-PI / 2, 0.8]]) for (const [q, c, f] of [[w + 3, G2, 1], [w + 1, G1, 0.9], [w - 1, W0, 0.72]]) { const n = round(L * k * f); for (let i = 0; i < n; i++) { const s = max(1, round(q * (1 - i / n) ** 1.6)); px(x + cos(a) * i - s / 2, y + sin(a) * i - s / 2, s, s, c); } }
}
/* 튕겨 낸 쪽으로 곧게 뻗는 힘 */
function thrust(o) {
  const u = since(o) / 0.2; if (u < 0 || u > 1) return; const a = atan2(sin(o.a) * K, cos(o.a)), X = o.x, Y = o.y * K - HIGH;
  for (let i = -3; i <= 3; i++) { const b = a + i * 0.1, r = 6 + (58 + 40 * hash(i + 5, o.n)) * out3(u); dash(X + cos(b) * r - sin(a) * i * 4, Y + sin(b) * r + cos(a) * i * 4, b, (34 - abs(i) * 6) * (1 - u), 3 * (1 - u) + 0.6, u < 0.45 ? W0 : u < 0.75 ? B1 : B2); }
}
/* 화면 전체를 덮되 (X, Y) 둘레 R 안은 도트 한 줄씩 비워 둠 */
function cover(how, c, X, Y, R) {
  const x0 = round(S.cx) - 60, y0 = round(S.cy) - 60, w = W + 120, h = H + 120, cx = round(X), cy = round(Y), ry = round(R * 0.8); g.globalCompositeOperation = how; g.fillStyle = c; g.beginPath();
  if (R < 1) into(x0, y0, w, h); else {
    const top = max(y0, cy - ry), end = min(y0 + h, cy + ry); if (top > y0) into(x0, y0, w, top - y0); if (end < y0 + h) into(x0, end, w, y0 + h - end);
    for (let y = top; y < end; y++) { const q = round(R * sqrt(max(0, 1 - ((y + 0.5 - cy) / ry) ** 2))), l = max(x0, cx - q), r = min(x0 + w, cx + q); if (l > x0) into(x0, y, l - x0, 1); if (r < x0 + w) into(r, y, x0 + w - r, 1); }
  }
  g.fill(); g.globalCompositeOperation = 'source-over';
}
export function drawClash() {
  const o = clashes[clashes.length - 1]; if (!STAGES.parry || !o) return; const f = since(o), X = o.x, Y = o.y * K - HIGH;
  if (f < D.back) { const R = f < 0 ? 0 : 620 * (f / D.back) ** 1.5; cover('saturation', '#808080', X, Y, R); cover('multiply', '#8e98b4', X, Y, R); if (f < 0.1 && !turning()) drawBody(); }
  for (const q of clashes) thrust(q);
  const t = o.t - waits(o.at), u = f < 0 ? 0 : f / 0.14; if (t >= 0 && u < 1) star(X, Y, 40 * min(1, 0.45 + t / 0.03) * (1 - u) ** 0.7, 8 * (1 - u * 0.7));
}
/* 되돌린 총알: 자리와 크기는 그대로, 색만 흰색과 파랑 */
export function drawBack(b, y) {
  const x = b.x, ex = x - b.vx * 0.04, ey = y - b.vy * 0.04 * K;
  for (const [c, w, r] of [[B2, 8.5, 9], [B1, 4, 6.5], [W0, 0, 4.5]]) { if (w) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(ex, ey); g.stroke(); } g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
}
export function shineParry(add) { for (const o of clashes) { const f = since(o); if (o.t >= waits(o.at)) add(o.x, o.y, 130, [255, 205, 110], 0.6 * (f < 0 ? 1 : exp(-f * 12)), HIGH, S); } }
