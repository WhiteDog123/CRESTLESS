/* 기사가 맞는 순간과 막는 순간. 맞은 점의 푸른 흰색 불똥, 피해만큼의 장갑 조각, 버티는 발이 긁는 자국, 때린 쪽 가장자리의 성긴 붉은 점
   규칙과 S 의 값은 건드리지 않음. 몸이 꺾이는 자세는 art/hero-poses.js 의 flinch. 시계(woundClock)는 게임이 멈춘 동안에도 감. 수치는 data/look.js */
import { CUT, LIP, RUT } from '../art/dirt.js';
import { hash, pane } from '../art/shapes.js';
import { DATA, H, K, VH, W, g } from '../core/config.js';
import { STAGES } from '../core/stages.js';
import { S } from '../core/state.js';
import { poly, px, spike } from './dots.js';
import { clod, from, grassy, keep, press, puff, rnd, toneOf } from './ground.js';
const { sin, cos, hypot, max, min, floor, round, abs, atan2, exp, PI } = Math, D = DATA.look.hit, HIGH = 26;
const wounds = [], plates = [], sparks = []; let count = 0;

/* 장갑 조각 하나의 크기와 도는 빠르기 */
export const piece = (big, i) => ({ w: big ? rnd(4.5, 7) : rnd(1.8, 3), h: big ? rnd(2.6, 4) : rnd(1.2, 2), a: rnd(0, 7), va: rnd(-16, 16), f: rnd(0, 7), vf: rnd(-15, 15), c: i % 3 === 1 ? 1 : 0 });
export const latest = () => wounds[wounds.length - 1];
/* ang: 때린 쪽, lost: 실제로 깎인 체력, block: 방패로 막음 */
export function wound(ang, lost, block) {
  from('hit'); const back = ang + PI, many = block ? floor(lost / 21) : max(1, round(lost / 9)), o = { a: ang, block, face: S.face, t: 0, n: ++count, x: S.x, y: S.y, lx: S.x, ly: S.y, marks: 0, beat: 0 };
  wounds.push(o); if (wounds.length > 6) wounds.shift();
  for (let i = 0; i < many; i++) { const p = piece(i < floor(lost / 20), i); /* 몸을 가리지 않게 몸 뒤쪽 옆에서 시작해 양옆으로 비켜 남 */
    const e = i % 2 ? 1 : -1, b = back + e * (block ? rnd(1.1, 1.7) : rnd(0.4, 1)), v = rnd(170, 300), r = block ? -20 : 12;
    plates.push({ ...p, of: o.n, x: S.x + cos(back) * r - sin(back) * e * 12, y: S.y + sin(back) * r + cos(back) * e * 12, z: HIGH + rnd(-8, 14), vx: cos(b) * v, vy: sin(b) * v, vz: rnd(70, 230), t: 0, life: rnd(2.6, 3.8), lie: false });
  }
  for (let i = 0; i < min(4, many + 1); i++) { const b = back + rnd(-0.5, 0.5), v = rnd(160, 380); sparks.push({ of: o.n, x: S.x, y: S.y, z: HIGH, vx: cos(b) * v, vy: sin(b) * v, vz: rnd(30, 170), c: i % 2 ? '#ffffff' : '#8fc8ff', t: rnd(0.14, 0.3) }); }
}
/* 늦은 패링으로 마지막 피해가 없던 일이 됨. [그 피격, 떨어졌던 조각] */
export function unwound() {
  const o = wounds.pop(); if (!o) return []; const gone = plates.filter(p => p.of === o.n); for (const l of [plates, sparks]) { const rest = l.filter(p => p.of !== o.n); l.length = 0; l.push(...rest); }
  return [o, gone];
}
/* 버티는 두 발이 땅을 긁고, 밀려나는 쪽 앞에 흙이 쌓임. 자국은 거리마다, 먼지는 1/60초마다 */
function drag(o, dt) {
  if (STAGES.dash && S.dash > 0) o.off = true; if (o.off) return; /* 대시로 빠져나가면 끌린 자국은 거기서 끝남 */
  o.beat += dt * 60; if (o.t > 0.42 || o.beat < 0.95) return; const beats = round(o.beat); o.beat -= beats;
  const mx = S.x - o.lx, my = S.y - o.ly, d = hypot(mx, my); if (d > 60) { o.lx = S.x; o.ly = S.y; return; } if (d < 2.2) return;
  from('hit'); const c = mx / d, s = my / d, n = floor(d / 2.2);
  for (let i = 1; i <= n; i++) for (const [f, w] of [[-4, 8], [7, -8]]) {
    const X = o.lx + c * (2.2 * i + f) - s * w, Y = o.ly + s * (2.2 * i + f) + c * w, m = ++o.marks;
    if (grassy(X, Y)) { press(RUT[m % 4], X, Y, D.life); if (m % 3 === 0) for (const e of [-1, 1]) press(LIP[(m + e + 4) % 4], X - s * e * 5, Y + c * e * 5, D.life); } else press(CUT[m % 4], X, Y, D.life * 0.86);
    if (m % 5 === 0) { const e = rnd(-1, 1); clod(X, Y, c * rnd(50, 150) - s * e * 70, s * rnd(50, 150) + c * e * 70, rnd(60, 160), false, rnd(2, 4) | 0); }
  }
  for (let i = 0; i < beats; i++) { const w = rnd(-10, 10), q = mx * i / beats, r = my * i / beats; puff(S.x - q + c * 10 - s * w, S.y - r + s * 10 + c * w, 0, c * 130 - s * w * 5, s * 130 + c * w * 5, rnd(3, 12), rnd(4, 7.5), rnd(0.35, 0.6), 4); }
  o.lx += c * n * 2.2; o.ly += s * n * 2.2;
}
export function woundClock(dt) {
  for (const o of wounds) { o.t += dt; if (S.stop <= 0 && o === wounds[wounds.length - 1]) drag(o, dt); }
  while (wounds.length && wounds[0].t > 1.6) wounds.shift();
}
export function woundStep(dt) {
  keep(plates, p => {
    if ((p.t += dt) > p.life) return false; if (p.lie) return true; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vz -= 620 * dt; p.a += p.va * dt; p.f += p.vf * dt;
    if (p.z < 0) { p.z = 0; if (abs(p.vz) < 60) { p.lie = true; p.f = 0.9; } p.vz *= -0.38; p.vx *= 0.5; p.vy *= 0.5; p.va *= 0.6; p.vf *= 0.6; } return true;
  });
  keep(sparks, p => { p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vz -= 600 * dt; if (p.z < 0) { p.z = 0; p.vz *= -0.4; p.vx *= 0.6; p.vy *= 0.6; } return (p.t -= dt) > 0; });
}
export function woundReset() { wounds.length = plates.length = sparks.length = 0; }
/* 기사의 자세가 볼 마지막 피격. 끝났으면 null */
export const flinchOf = () => { const o = STAGES.hit && wounds[wounds.length - 1]; return o && o.t <= 0.75 ? o : null; };

/* ---------- 그리기 ---------- */
export function drawPlateShade() { if (STAGES.hit) for (const p of plates) px(p.x + p.z * 0.6 - p.w / 2, p.y * K - p.z * 0.25, round(p.w * 1.4), 2, 'rgba(16,24,20,.35)'); }
export function listPlates(list) { if (STAGES.hit) for (const p of plates) list.push([p.t < 0.45 ? min(p.y, S.y - 1) : p.y, () => { if (p.life - p.t > 0.5 || !(floor(p.t * 22) & 1)) drawPlate(p); }]); }
const EDGE = '#141a2e', FACE = [['#f4f8ff', '#b4c8ea', '#5d76a8'], ['#7db4ff', '#2f66cc', '#1c3c86']];
export function drawPlate(p) {
  const X = round(p.x), Y = round(p.y * K - p.z), c = cos(p.a), s = sin(p.a), q = max(0.28, abs(cos(p.f))), box = (w, t) => [[-w, -t], [w * 0.7, -t], [w, t], [-w * 0.8, t]].map(([u, v]) => [X + u * c - v * q * s, Y + (u * s + v * q * c) * (p.lie ? 0.7 : 1)]), up = cos(p.f);
  poly(box(p.w + 1.2, p.h + 1.4), EDGE); poly(box(p.w, p.h), FACE[p.c][min(2, (up > 0.45 ? 0 : up > -0.3 ? 1 : 2) + (!p.bright && toneOf(p.x, p.y)[0] < 0.6 ? 1 : 0))]);
}
/* 맞은 한 점에서 때린 쪽으로 되튀는 짧은 불똥 */
export function drawWound() {
  if (!STAGES.hit) return; for (const p of sparks) px(p.x - 1, p.y * K - p.z - 1, 2, 2, p.c);
  for (const o of wounds) {
    const u = o.t / 0.11; if (u > 1) continue; const r = o.block ? 26 : 11, X = o.x + cos(o.a) * r, Y = (o.y + sin(o.a) * r) * K - HIGH, a = atan2(sin(o.a) * K, cos(o.a)), L = 30 * (o.block ? 0.8 : 1) * min(1, 0.5 + o.t / 0.03) * (1 - u) ** 0.6;
    for (const [b, k] of [[0, 1], [0.75, 0.7], [-0.75, 0.7], [1.7, 0.45], [-1.7, 0.45]]) { spike(X, Y, a + b, L * k + 3, 5, '#4a94f0'); spike(X, Y, a + b, L * k, 3, '#ffffff'); }
  }
}
export function shineWound(add) { for (const o of wounds) add(o.x + cos(o.a) * 20, o.y + sin(o.a) * 20, 90, [190, 220, 255], 0.5 * exp(-o.t * 16), HIGH, S); }

/* 화면 가장자리: 때린 쪽 한가운데에만 얇고 성긴 붉은 점. 고른 격자로 보이지 않게 문턱을 흩뜨림. 붉은색은 기사가 맞을 때에만 */
const QW = W / 2, QT = H / 2, veil = pane(QW, QT), vx = veil.getContext('2d'), im = vx.createImageData(QW, QT), ink = new Uint32Array(im.data.buffer), RED = 0xff3a30c4, REACH = 84, BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const GRAIN = Float32Array.from({ length: QW * QT }, (_, i) => { const X = i % QW, Y = floor(i / QW); return (BAYER[(Y & 3) * 4 + (X & 3)] + 0.5) / 16 * 0.5 + hash(X, Y) * 0.5; });
const edge = a => { const QH = VH / 2, dx = cos(a), dy = sin(a) * K, m = min(QW / 2 / max(1e-6, abs(dx)), QH / 2 / max(1e-6, abs(dy))); return [QW / 2 + dx * m, QH / 2 + dy * m]; };
/* 그 가장자리 한가운데와, 가장자리를 따라 v 만큼 옆의 자리(세계의 화면 점) */
export const rim = a => { const [x, y] = edge(a), side = x < 1 || x > QW - 1; return { at: v => ({ x: round(S.cx) + max(0, min(W, x * 2 + (side ? 0 : v))), y: round(S.cy) + max(0, min(VH, y * 2 + (side ? v : 0))) }) }; };
/* back: 되감기는 피격과 남은 정도(late.js) */
export function drawEdgeHit(back) {
  const live = wounds.filter(o => o.t < D.edge).map(o => [o, 1]); if (back && back[0].t < D.edge) live.push(back); if (!live.length) return; ink.fill(0); const QH = VH / 2; /* 그림은 화면 전체의 크기로 두고 보이는 높이까지만 칠함 */
  for (const [o, rest] of live) {
    const p = (1 - o.t / D.edge) ** 0.8 * rest, thick = (o.block ? 10 : 13) * (0.5 + 0.5 * p), full = (o.block ? 0.58 : 0.78) * p, [ex, ey] = edge(o.a);
    for (let Y = max(0, floor(ey - REACH)); Y < min(QH, ey + REACH); Y++) for (let X = max(0, floor(ex - REACH)); X < min(QW, ex + REACH); X++) {
      const near = 1 - ((X + 0.5 - ex) ** 2 + (Y + 0.5 - ey) ** 2) / REACH ** 2, q = near <= 0 ? 0 : 1 - min(X, Y, QW - 1 - X, QH - 1 - Y) / (thick * near); if (q > 0 && full * near * q ** 0.7 > GRAIN[Y * QW + X]) ink[Y * QW + X] = RED;
    }
  }
  vx.putImageData(im, 0, 0); g.globalAlpha = 0.86; g.drawImage(veil, 0, 0, W, H); g.globalAlpha = 1;
}
