/* 배경의 깊이(비주얼 단계 depth)에 쓰는 그림: 담 너머 안개 속의 왕궁, 쓰러진 왕의 석상, 카메라 앞을 스치는 폐허
   왕궁은 둥근 탑, 박공, 눈 문장, 무너진 탑, 아치로 이루어짐. 빛으로 칠하는 일은 부르는 쪽(view/depth.js)이 맡음 */
import { b, cl, rgb } from './sprite.js';
import { hash, noise, oct, pane } from './shapes.js';
const { abs, cos, floor, hypot, max, min, round, sqrt, PI } = Math, tones = a => a.map(rgb);
const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16); export const dith = (x, y) => BAY[(y & 3) * 4 + (x & 3)];
export const HAZE = [186, 198, 190], HH = 190, GX = 780; /* 안개의 색, 왕궁 그림의 높이, 앞 그림에서 정문의 가운데 */

/* ---------- 왕궁. back 은 뒤쪽의 긴 아치와 첨탑, front 는 정문 ---------- */
const eyeMark = (x, y, r, t = r * 0.05) => { const d = hypot(x, y), e = abs(abs(y) - r * 0.42 * (1 - (x / (r * 0.8)) ** 2)); return abs(d - r) < t * 1.2 || abs(x) < r * 0.8 && e < t || d < r * 0.28 && d > r * 0.15; };
const B = HH - 1, to4 = (A, j, q) => { A[j] = q[0]; A[j + 1] = q[1]; A[j + 2] = q[2]; };
const paint = (w, f) => { const c = pane(w, HH), im = c.getContext('2d').createImageData(w, HH), D = im.data; f.draw((x, y, v) => { x = round(x); y = round(y); if (x < 0 || y < 0 || x >= w || y >= HH) return; const i = (y * w + x) * 4; to4(D, i, cl((y - (HH - 58)) / 58) * 0.62 > dith(x, y) ? f.fog : f.pal[v]); D[i + 3] = 255; }); c.getContext('2d').putImageData(im, 0, 0); return c; };
/* 네모난 탑: 해가 있는 왼쪽이 밝고 오른쪽이 어두움. top(q) 위에서 깎이는 높이 */
const tower = (set, x, w, hh, top = () => 0) => { for (let q = 0; q < w; q++) { const v = q < w * 0.2 ? 2 : q > w * 0.68 ? 0 : 1; for (let z = 0; z < hh - top(q); z++) set(x + q, B - z, z % 9 === 0 && hash(x + (q >> 3), z) > 0.45 ? max(0, v - 1) : v); } };
const hole = (set, x, z, w, hh, v) => { for (let q = 0; q < w; q++) { const u = (q + 0.5) / w * 2 - 1, r = sqrt(1 - u * u) * w * 0.55; for (let y = 0; y < hh + r; y++) set(x + q, B - z - y, q < w * 0.25 ? 0 : v); } };
const slab = (set, x, z, w, n) => { for (let q = 0; q < w; q++) for (let y = 0; y < n; y++) set(x + q, B - z - y, 2); }, jag = (n, seed) => q => floor(hash(q >> 2, seed) * n);
const row = (set, x, n, gap, hh, w, broken) => { for (let k = 0; k <= n; k++) { const a = x + k * gap, bad = broken.includes(k); tower(set, a, w, bad ? hh * (0.3 + 0.4 * hash(k, x)) : hh, bad ? jag(9, k + x) : undefined); if (!bad) slab(set, a - 2, hh, w + 4, 4); if (k < n && !bad && !broken.includes(k + 1)) for (let q = 0; q < gap; q++) { const u = (q - w + 0.5) / (gap - w) * 2 - 1, r = q < w ? 0 : sqrt(max(0, 1 - u * u)) * (gap - w) * 0.5; for (let z = hh - (gap - w) * 0.5 + r; z < hh + 15; z++) set(a + q, B - z, z > hh + 11 ? 2 : 1); } } };
export const back = () => paint(1240, { pal: tones(['#93a7a6', '#a3b4ae', '#b7c4b8']), fog: HAZE, draw(set) { /* 뒤쪽: 긴 아치 줄과 가는 첨탑 */
  row(set, 20, 8, 44, 82, 11, [3, 4]); row(set, 430, 4, 44, 92, 11, [1]); row(set, 700, 10, 44, 86, 11, [2, 6, 7]);
  for (const [x, w, t, bad] of [[150, 26, 128, 0], [560, 32, 158, 1], [806, 24, 146, 0], [1040, 30, 120, 1]]) { tower(set, x, w, t, bad ? jag(22, x) : undefined); if (!bad) for (let q = 0; q < w + 6; q++) { const u = abs(q / (w + 5) * 2 - 1); for (let z = 0; z < (1 - u) * 40; z++) set(x - 3 + q, B - t - z, q < w * 0.3 ? 2 : q > w * 0.6 ? 0 : 1); } hole(set, x + w / 2 - 3, t - 34, 6, 12, 0); }
} });
export const front = () => paint(1560, { pal: tones(['#5f7375', '#748783', '#97a497', '#4d6064']), fog: [164, 178, 172], draw(set) {
  row(set, 60, 6, 58, 86, 15, [2, 5]); row(set, 1010, 7, 58, 80, 15, [1, 4, 5]);
  const w = 184, x0 = GX - w / 2; tower(set, x0, w, 98); for (let q = 0; q < w + 12; q++) { const z = 56 * (1 - abs(q - w / 2 - 6) / (w / 2 + 6)), bad = q > 118 && q < 160 ? 14 + hash(q >> 2, 2) * 22 : 0; for (let y = 0; y < z - bad; y++) set(x0 - 6 + q, B - 98 - y, y > z - bad - 3 ? 2 : q > w * 0.7 ? 0 : 1); }
  for (let y = -40; y <= 40; y++) for (let x = -40; x <= 40; x++) { if (hypot(x, y) < 39) set(GX + x, B - 90 + y, 3); if (eyeMark(x, y, 36, 1.9) && !(x > 18 && y < -16)) set(GX + x, B - 90 + y, 2); }
  hole(set, GX - 17, 0, 34, 24, 3);
  tower(set, x0 - 36, 44, 104); for (let y = 0; y < 44; y++) { const r = 25 * cos(y / 44 * PI / 2); for (let q = -r; q < r; q++) set(x0 - 14 + q, B - 104 - y, q < -r * 0.45 ? 2 : q > r * 0.35 ? 0 : 1); } hole(set, x0 - 18, 68, 8, 16, 3);
  tower(set, x0 + w - 8, 46, 96, jag(26, 9)); hole(set, x0 + w + 10, 46, 8, 16, 3);
} });
export function skyPic(w) {
  const c = pane(w, HH), im = c.getContext('2d').createImageData(w, HH), T = tones(['#a9bdc0', '#b4c5c3', '#c0cdc5', '#cbd5c9']);
  for (let y = 0, i = 0; y < HH; y++) for (let x = 0; x < w; x++, i += 4) { to4(im.data, i, T[max(0, min(3, floor(y / HH * 3 + (noise(x / 70, y / 9) - 0.5) * 1.6 + dith(x, y))))]); im.data[i + 3] = 255; }
  c.getContext('2d').putImageData(im, 0, 0); return c;
}

/* ---------- 쓰러진 왕의 석상 ---------- */
const big = (parts, s) => parts.map(p => ({ ...p, x: p.x * s, y: p.y * s, z: p.z * s, w: p.w * s, d: p.d * s, h: p.h * s, ox: p.ox * s, oy: p.oy * s }));
/* 하늘을 보고 누운 얼굴. 왕관은 -x 쪽이라 돌려 놓으면 화면 위를 향함 */
const HEAD = [
  b('S', 0, 0, 9, 58, 50, 22, { tw: 0.88, td: 0.84 }), b('S', 30, 0, 8, 20, 32, 18, { tw: 0.7, td: 0.7 }), b('S', -30, 0, 11, 13, 58, 25, { td: 0.95 }), /* 얼굴, 턱, 왕관의 띠 */
  ...[-24, -12, 0, 12, 24].map((y, i) => b('S', -47 - (i === 2 ? 5 : i % 2 ? 1 : 0), y, 11, 25 + (i === 2 ? 10 : 0), 8, 14, { td: 0.6 })), ...oct('R', -30, 0, 24, 6, 3),
  b('S', -15, 0, 21, 7, 42, 5, { td: 0.9 }), b('N', -7, 11.5, 20.4, 7, 13, 1.6), b('N', -7, -11.5, 20.4, 7, 13, 1.6), b('S', 3, 0, 22, 25, 7, 8, { tw: 0.5, td: 0.5, ox: 4 }), b('N', 21, 0, 19.6, 3, 20, 2), b('M', -24, 20, 23, 22, 14, 3, { tw: 0.6, td: 0.6 }), b('M', 14, -19, 18, 20, 10, 4, { tw: 0.6, td: 0.6 })];
/* 머리와 몸, 다리로 갈라짐 */
export const KING = big([
  ...big(HEAD, 0.62).map(p => ({ ...p, x: p.x - 86 })),
  b('S', -26, 3, 7, 52, 50, 20, { tw: 0.86, td: 0.72 }), b('S', -30, 3, 18, 30, 26, 5, { tw: 0.7, td: 0.6 }), ...oct('R', -28, 3, 21, 7.5, 2), b('S', -40, -29, 8, 28, 24, 20, { tw: 0.7, td: 0.6 }), b('S', -38, 35, 7, 28, 24, 18, { tw: 0.7, td: 0.6 }), /* 가슴과 어깨 */
  b('S', -8, 38, 6, 38, 12, 12, { rz: -14, td: 0.8 }), b('S', -6, -34, 5, 40, 12, 11, { rz: 22, td: 0.8 }), b('S', 14, -20, 8, 13, 12, 11),
  b('S', 24, 5, 6, 30, 40, 14, { rz: 7, td: 0.8, tw: 0.9 }), b('S', 58, -7, 5, 44, 15, 12, { rz: 5, td: 0.8 }), b('S', 56, 17, 5, 38, 15, 12, { rz: 14, td: 0.8 }), b('S', 92, 28, 4, 24, 14, 11, { rz: 34, td: 0.8 }), b('S', 90, -5, 6, 14, 17, 14), /* 다리 */
  b('S', 24, -28, 12, 7, 26, 5, { rz: 6 }), b('S', 56, -32, 9, 58, 8, 3.4, { rz: 6, td: 0.5 }), b('S', 108, -38, 4, 34, 8, 3.4, { rz: -13, td: 0.5 }), /* 칼 */
  b('M', -18, 16, 19, 18, 14, 2.4, { tw: 0.6, td: 0.6 }), b('M', 30, 14, 14, 14, 12, 2, { tw: 0.6 })], 1.12);

/* ---------- 카메라 앞을 스치는 폐허: 기둥의 부품과 마른 풀 ---------- */
const drum = (x, n, r, seed) => Array.from({ length: n }, (_, i) => oct('S', x + (hash(i, seed) - 0.5) * 4, 0, 24 + i * 40, r - (i % 2) * 1.6, 39)).flat();
export const pillar = (n, seed) => [...drum(0, n, 28, seed), b('S', 6, 0, n * 40 + 14, 34, 32, 22, { tw: 0.3, td: 0.5, ox: 9 }), b('M', -6, 26, n * 40 - 14, 16, 5, 44, { rx: 180, tw: 0.3 })];
export const weeds = seed => { const c = pane(150, 140), x = c.getContext('2d'); for (let i = 0; i < 60; i++) { const x0 = 24 + hash(i, seed) * 102, len = 34 + hash(i, seed + 1) * 96, lean = (hash(i, seed + 2) - 0.4) * 46; for (let z = 0; z < len; z++) { const u = z / len; x.fillStyle = u > 0.86 ? '#71804e' : u > 0.6 ? '#3d5038' : i % 3 ? '#26332b' : '#2f3f30'; x.fillRect(round(x0 + lean * u * u), 139 - z, u < 0.55 ? 3 : u < 0.85 ? 2 : 1, 1); } if (i % 5 === 0) { x.fillStyle = '#7f8456'; x.fillRect(round(x0 + lean) - 1, 134 - len, 3, 7); } } return c; };
