/* 조준 사격 한 발. 새하얀 창이 부서지고, 기사가 반동을 버티고, 쏜 지 0.1초 뒤 지나간 길의 땅이 갈라짐
   규칙과 S 의 값은 건드리지 않음. 기사의 자세는 art/hero-poses.js 의 recoil. 수치는 data/look.js */
import { hash, noise } from '../art/shapes.js';
import { DATA, H, K, W, Z, g } from '../core/config.js';
import { STAGES } from '../core/stages.js';
import { S } from '../core/state.js';
import { cl, dash, out3, px } from './dots.js';
import { clod, crack, from, luck, puff, rnd } from './ground.js';
const { sin, cos, hypot, max, min, floor, ceil, round, abs, atan2, exp, PI } = Math, D = DATA.look.shot;
const W0 = '#ffffff', W1 = '#d8f0ff', B1 = '#8fc8ff', B2 = '#4a94f0', B3 = '#2a5cbe', LATE = 0.1, SPEED = 1700, shots = [], haze = []; let count = 0;

/* b: 규칙이 놓은 빔, hits: 꿰뚫은 적의 자리 */
export function shoot(b, hits) {
  from('shot'); const x = b.x2 - b.x1, y = b.y2 - b.y1, len = hypot(x, y) || 1, Y = b.y1 * K - b.z1, DY = b.y2 * K - Z - Y;
  const o = { b, hits, n: ++count, t: 0, len, ux: x / len, uy: y / len, X: b.x1, Y, a: atan2(DY, x), long: hypot(x, DY), bits: [], ran: 0, last: null };
  for (let s = 14; s < o.long; s += rnd(3, 6)) { const side = luck() < 0.5 ? -1 : 1; o.bits.push({ s, d: side * rnd(3, 7), vs: rnd(50, 190), vd: side * rnd(10, 75), l: rnd(10, 28), w: rnd(1, 3), at: 0.05 + s / o.long * 0.13 + rnd(0, 0.03), life: rnd(0.2, 0.42) }); }
  shots.push(o);
}
/* 빔이 지난 길을 따라 땅이 갈라짐. 5점마다 한 토막 */
function plough(o, to) {
  const sx = -o.uy, sy = o.ux;
  for (let s = max(26, ceil(o.ran / 5) * 5); s < to; s += 5) {
    const wob = (noise(s / 13, o.n * 7) - 0.5) * 7, x = o.b.x1 + o.ux * s + sx * wob, y = o.b.y1 + o.uy * s + sy * wob;
    if (o.last) crack(o.last[0], o.last[1], x, y, 1.4 + noise(s / 19, 3) * 4.4 * min(1, s / 90), D.crack, noise(s / 8, 50)); o.last = [x, y];
    if (luck() < D.dust) { const q = luck() < 0.5 ? -1 : 1; puff(x + sx * q * 4, y + sy * q * 4, 0, sx * q * rnd(40, 100), sy * q * rnd(40, 100), rnd(3, 9), rnd(3, 5.5), rnd(0.35, 0.6), 3.6); }
    if (luck() < D.dirt) { const q = luck() < 0.5 ? -1 : 1; clod(x, y, sx * q * rnd(20, 90) + o.ux * 30, sy * q * rnd(20, 90) + o.uy * 30, rnd(70, 190), false, rnd(2, 4) | 0); }
    if (luck() < 0.3) haze.push({ x: x + rnd(-3, 3), y, t: -rnd(0.05, 0.5), life: rnd(0.6, 1.1), p: rnd(0, 6) });
  }
  o.ran = max(o.ran, to);
}
export function shotStep(dt) {
  from('shot');
  for (const o of shots) {
    const was = o.t; o.t += dt; if (o.t > LATE && o.ran < o.len) plough(o, min(o.len, (o.t - LATE) * SPEED));
    if (was < 0.06 && o.t >= 0.06) for (let i = 0; i < 9; i++) { const a = atan2(o.uy, o.ux) + PI + rnd(-0.9, 0.9); puff(S.x - o.ux * 8, S.y - o.uy * 8, 0, cos(a) * rnd(50, 120), sin(a) * rnd(50, 120), rnd(2, 7), rnd(3.5, 5.5), rnd(0.35, 0.55), 3.4); } /* 버티는 발밑 */
  }
  while (shots.length && shots[0].t > 1.8) shots.shift();
  let n = 0; for (const p of haze) if ((p.t += dt) < p.life) haze[n++] = p; haze.length = n;
}
export function shotReset() { shots.length = haze.length = 0; }

/* 길 양쪽의 풀이 바깥으로 갈라졌다가 돌아옴: [눕힘, 밝기] */
export function furrow(q) {
  let b = 0, l = 0;
  for (const o of shots) {
    const T = o.t - LATE; if (T < -0.04 || T > 1.66) continue; const dx = q.x - o.b.x1, dy = q.y - o.b.y1, s = dx * o.ux + dy * o.uy, d = dy * o.ux - dx * o.uy; if (s < 8 || s > o.len + 10 || abs(d) > 52) continue;
    const a = T + 0.01 - s / 1500 - abs(d) / 420; if (a < 0) continue; const v = (1 - abs(d) / 52) ** 0.6 * min(1, a / 0.05) * exp(-max(0, a - 0.25) * 3.4) * (1 + 0.25 * sin(a * 24));
    b += (d >= 0 ? -o.uy : o.uy) * 9 * v + (abs(o.uy) < 0.35 ? (q.x * 7 % 2 > 1 ? 4 : -4) * v : 0); l += 0.4 * v;
  }
  return b || l ? [b, l] : null;
}

/* ---------- 그리기 ---------- */
/* 창의 at 자리에서 [폭, 색]. 처음에는 온전하고, 껍질은 총구 쪽부터 부서지며 심은 가늘어짐 */
function beam(o, at) {
  const t = o.t, tip = min(1, (o.long - at) / 70) ** 0.7 * min(1, 0.35 + at / 60), core = 8 * (1 - out3((t - 0.03) / 0.2)) * tip, shell = at > (t - 0.05) / 0.13 * o.long + noise(at / 6, o.n) * 26 ? 17 * tip : 0;
  return [[shell, B2], [shell * 0.8, B1], [max(core, shell * 0.62), W0]];
}
function slab(o, s0, s1) {
  const c = cos(o.a), s = sin(o.a), flat = abs(c) > abs(s), d = flat ? abs(c) : abs(s), n0 = round(flat ? o.X + c * s0 : o.Y + s * s0), n1 = round(flat ? o.X + c * s1 : o.Y + s * s1), way = n1 >= n0 ? 1 : -1;
  for (let n = n0; way * (n1 - n) > 0; n += way) { const at = flat ? (n - o.X) / c : (n - o.Y) / s, mid = flat ? o.Y + s * at : o.X + c * at; for (const [w, col] of beam(o, at)) if (w > 0) { const q = max(1, round(w / d)), m = round(mid - q / 2); flat ? px(n, m, 1, q, col) : px(m, n, q, 1, col); } }
}
const PIECE = 34, seen = (x, y) => x > S.cx - 50 && x < S.cx + W + 50 && y > S.cy - 50 && y < S.cy + H + 50;
export function listShot(list) {
  if (!STAGES.shot) return;
  for (const o of shots) {
    const c = cos(o.a), s = sin(o.a), deep = v => o.b.y1 + (o.b.y2 - o.b.y1) * min(1, v / o.long);
    if (o.t < 0.24) for (let q = 0; q < o.long; q += PIECE) if (seen(o.X + c * q, o.Y + s * q)) { const e = min(o.long, q + PIECE); list.push([deep((q + e) / 2), () => slab(o, q, e)]); }
    if (o.t < 0.72) for (const p of o.bits) {
      const a = o.t - p.at; if (a < 0 || a > p.life) continue; const u = a / p.life, q = p.s + p.vs * a, d = p.d + p.vd * a, x = o.X + c * q - s * d, y = o.Y + s * q + c * d; if (!seen(x, y)) continue;
      list.push([deep(q) + 1, () => dash(x, y, o.a, p.l * (1 - u * 0.6), p.w * (1 - u), u < 0.25 ? W0 : u < 0.5 ? B1 : u < 0.8 ? B2 : B3)]);
    }
    if (o.t < 0.2) for (const [x, y] of o.hits) list.push([y + 30, () => needles(o, x, y)]);
    if (o.t < 0.05) list.push([o.b.y1 + 30, () => { const L = 26 * (1 - o.t / 0.07 * 0.6); for (const a of [o.a + PI / 2, o.a - PI / 2]) { dash(o.X, o.Y, a, L, 5, B1); dash(o.X, o.Y, a, L * 0.8, 3, W0); } }]); /* 총구 */
  }
  for (const p of haze) if (p.t > 0) list.push([p.y, () => drawHaze(p)]);
}
/* 꿰뚫고 나간 쪽으로 튀는 바늘 */
function needles(o, x, y) {
  const u = o.t / 0.2;
  for (let i = 0; i < 7; i++) { const a = o.a + (i - 3) * 0.13 + (hash(i, o.n) - 0.5) * 0.14, r = 14 + (50 + 60 * hash(i, o.n + 5)) * (0.25 + 0.75 * out3(u)), l = (18 + 26 * hash(i, o.n + 9)) * (1 - u * 0.8); dash(x + cos(a) * r, y * K - Z + sin(a) * r, a, l, 1.6 * (1 - u) + 0.6, u < 0.4 ? W0 : B1); }
}
function drawHaze(p) { const u = p.t / p.life, Y = p.y * K - 2 - u * 24; g.globalAlpha = 0.5 * (1 - u); for (let i = 0; i < 5; i++) px(p.x + sin(p.p + u * 5 + i * 0.7) * 2.4, Y - i * 2, 1, 2, u < 0.3 ? B1 : W1); g.globalAlpha = 1; }
/* 창의 빛과 달아오른 땅의 빛 */
export function shineShot(add) {
  for (const o of shots) {
    const T = o.t - LATE, n = min(4, floor(o.len / 110)), f = exp(-o.t * 9) * 0.5, m = max(1, min(4, floor(o.len / 120)));
    if (T < 0.94) for (let i = 1; i <= n; i++) if (o.ran > o.len * i / (n + 1)) add(o.b.x1 + o.ux * o.len * i / (n + 1), o.b.y1 + o.uy * o.len * i / (n + 1), 62, [90, 160, 255], 0.5 * cl(0.96 - T), 4);
    if (f > 0.03) for (let i = 0; i <= m; i++) add(o.b.x1 + (o.b.x2 - o.b.x1) * i / m, o.b.y1 + (o.b.y2 - o.b.y1) * i / m, i ? 120 : 140, [165, 205, 255], f, 22, S);
  }
}
