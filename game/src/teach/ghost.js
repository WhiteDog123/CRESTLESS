/* 빛으로 된 몸을 그림. 움직임은 미리 구워 둔 그림(tape.js, tools/ghost.mjs 가 만듦)이고 빛은 여기서 입힘. 자리는 발밑이고 y 는 화면의 세로 */
import { pane } from '../art/shapes.js';
import { K, g } from '../core/config.js';
import { SHEET, TAPE } from './tape.js';
export const RISE = 0.95;
const { sin, cos, min, max, round, floor, PI } = Math, COOL = ['#eafcff', '#8fe6f2', '#4aa9c9'], RGB = COOL.map(c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)));
export const cl = v => max(0, min(1, v));
const hash = (a, c) => { const v = sin(a * 127.1 + c * 311.7) * 43758.5453; return v - floor(v); };
const sheet = new Image(), made = new Map(); let work = null; sheet.src = SHEET; export const loaded = sheet.decode();

/* 바라보는 쪽에 가장 가까운 그림의 차례 */
const turn = (A, face) => { const n = A.turns; return n === 1 ? 0 : (round((face - (n === 4 ? PI / 4 : 0)) / (2 * PI / n)) % n + n) % n; };
/* 그림이 실제로 바라보는 쪽 */
export const facing = (name, face) => { const A = TAPE[name]; return A.turns === 1 ? PI / 4 : turn(A, face) * 2 * PI / A.turns + (A.turns === 4 ? PI / 4 : 0); };
/* 그 동작의 t 초의 그림. 처음 쓸 때 한 장씩 만듦 */
export function look(name, t, face = PI / 4) {
  const A = TAPE[name], i = turn(A, face) * A.n + max(0, min(A.n - 1, floor(t * A.rate + 1e-6))), key = name + i; if (made.has(key)) return made.get(key);
  const { w, h } = A, x = work || (work = pane(200, 140).getContext('2d', { willReadFrequently: true })); x.clearRect(0, 0, w, h); x.drawImage(sheet, i % A.cols * w, A.top + floor(i / A.cols) * h, w, h, 0, 0, w, h);
  const im = x.getImageData(0, 0, w, h), d = im.data, src = d.slice(), on = (u, v) => u >= 0 && v >= 0 && u < w && v < h && src[(v * w + u) * 4 + 3] > 60, dots = [];
  for (let v = 0; v < h; v++) for (let u = 0; u < w; u++) {
    const p = (v * w + u) * 4; if (!on(u, v)) { d[p + 3] = 0; continue; } const edge = !on(u - 1, v) || !on(u + 1, v) || !on(u, v - 1) || !on(u, v + 1), k = edge || src[p] > 200 ? 0 : src[p] > 100 ? 1 : 2;
    d[p] = RGB[k][0]; d[p + 1] = RGB[k][1]; d[p + 2] = RGB[k][2]; d[p + 3] = 255 * (edge ? 0.95 : v % 3 ? 0.74 : 0.42); if (u % 2 && v % 2) dots.push([u - A.cx, v - A.cy, k > 1 ? 1 : 0]);
  }
  const c = pane(w, h); c.getContext('2d').putImageData(im, 0, 0); const r = { c, dots, cx: A.cx, cy: A.cy, col: COOL }; made.set(key, r); return r;
}
/* 움직이며 나아간 거리 */
export const gone = (name, t, face) => { const A = TAPE[name], q = A.go; return q ? q[max(0, min(q.length - 1, floor(t * TAPE[name].rate + 1e-6)))] : [0, 0]; };
export function body(im, x, y, a) { g.globalAlpha = 0.3 * a; g.fillStyle = im.col[2]; g.beginPath(); g.ellipse(x, y, 17, 8, 0, 0, 7); g.fill(); g.globalAlpha = a; g.drawImage(im.c, round(x) - im.cx, round(y) - im.cy); g.globalAlpha = 1; }
/* 발끝부터 풀려 위로 피어오름. t 가 RISE 일 때 끝남 */
export function rise(im, x, y, t, a0 = 1) {
  const X = round(x), Y = round(y);
  im.dots.forEach(([dx, dy, dark], i) => { const u = cl((t - cl(-dy / 78) * 0.3 - hash(i, 1) * 0.1) / 0.55), a = 1 - u; if (a <= 0) return; g.globalAlpha = min(1, a * 1.7) * a0; const w = a > 0.45 ? 2 : 1; g.fillStyle = a < 0.75 && hash(i, 4) < 0.4 ? '#ffffff' : im.col[dark]; g.fillRect(X + dx + round(sin(u * 5 + hash(i, 2) * 6) * 5 * u), Y + dy - round((26 + 34 * hash(i, 3)) * u * u + 8 * u), w, w); }); g.globalAlpha = 1;
}
/* 사벨의 궤적과 대시의 바람: 게임의 효과를 빛의 색으로 흉내만 냄 */
export function trail(A, name, t, x, y, face, a, col = COOL) {
  const q0 = facing(name, face), c0 = cos(q0), s0 = sin(q0);
  if (A.cuts) A.cuts.forEach((c, n) => { const u = (t - c - 0.04) / 0.22; if (u < 0 || u > 1) return; const way = n === 1 ? -1 : 1, a0 = face - way * 1.4, big = n === 2 ? 5.6 : 2.8, out = 1 - (1 - cl(u * 2.2)) ** 3; g.fillStyle = COOL[0]; g.globalAlpha = (1 - u) * 0.9 * a; for (let i = 0; i < 70; i++) { const v = i / 70; if (v > out || v < u * 1.1 - 0.1) continue; const q = a0 + way * big * v, w = round(1 + 4 * sin(PI * v)); g.fillRect(round(x + cos(q) * 50), round(y - 22 + sin(q) * 50 * K), w, w); } });
  if (name === 'dash') { const u = t - 0.25, fade = 1 - cl((u - 0.2) / 0.15); if (u > 0 && fade > 0) for (let i = 0; i < 6; i++) { const s = (i - 2.5) * 7, l = 34 + 10 * (i % 3); g.globalAlpha = 0.6 * fade * a; g.fillStyle = col[1]; for (let k = 16; k < l + 16; k += 2) g.fillRect(round(x - c0 * k * 1.1 - s0 * s * 0.85), round(y - 26 - s0 * k * K * 1.1 + c0 * s * 0.85 + (s0 ? 0 : s * 0.15)), 2, 1); } }
  g.globalAlpha = 1;
}
