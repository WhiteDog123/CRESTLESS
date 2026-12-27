import { Buffer3 } from './raster.js';
import { TAU, KY, b, rad, rgb } from './sprite.js';
import { bend, gap } from '../../kit/walls.js';
import { bone, cos, hash, noise, oct, pane, put, sin } from './shapes.js';

export const wallParts = (n, seed, tall) => Array.from({ length: n }, (_, i) => {
  const x = (i - (n - 1) / 2) * 23, k = Math.max(1, Math.round(tall * (0.45 + 0.75 * hash(i, seed)) * (i === n - 1 ? 0.4 : 1))), out = [];
  for (let j = 0; j < k; j++) out.push(b('S', x + (j % 2 ? 5 : 0), (hash(i, j + seed) - 0.5) * 2.4, 8.5 + j * 17, 22.4, 23 - j, 16.4, { tw: 0.97, td: 0.96 }));
  if (hash(i, seed + 5) > 0.35) out.push(b('M', x + (k % 2 ? 0 : 5), 0, k * 17 + 1, 21, 21, 3.4, { tw: 0.8, td: 0.8 }), b('M', x + 5, 12, k * 17 - 6, 6, 2.4, 13, { rx: 180, tw: 0.4 }));
  return out;
}).flat();
export const rubble = (n, seed, w, d) => Array.from({ length: n }, (_, i) => { const s = 5 + hash(i, seed) * 8; return b(hash(i, seed + 2) > 0.75 ? 'M' : 'S', (hash(i, seed + 3) - 0.5) * w, (hash(i, seed + 4) - 0.5) * d, s * 0.35, s * 1.3, s, s * 0.75, { rz: hash(i, seed + 6) * 90, tw: 0.8, td: 0.75 }); });
export const column = (h, seed) => [b('S', 0, 0, 5, 36, 36, 10, { tw: 0.94, td: 0.94 }), ...Array.from({ length: h }, (_, i) => oct('S', (hash(i, seed) - 0.5) * 2, 0, 20 + i * 20, 13.5 - (i % 2) * 0.8, 19.4)).flat(), b('S', 3, 0, 13 + h * 20, 17, 16, 9, { tw: 0.4, td: 0.6, ox: 4 }), b('M', -2, 8, 11, 24, 12, 4, { tw: 0.8, td: 0.6 }), b('M', -5, 12, h * 20 - 4, 7, 3, 22, { rx: 180, tw: 0.35 })];
/* 잠든 거대 기계: 머리와 어깨, 땅을 짚은 손만 드러남 */
export const giant = [
  b('R', 0, -6, 20, 74, 58, 48, { tw: 0.78, td: 0.72 }), b('R', 0, 0, 52, 50, 40, 22, { tw: 0.55, td: 0.6 }), b('N', 0, 25, 30, 44, 6, 17, { tw: 0.9, rx: 12 }), ...oct('R', 0, 28, 31, 14, 6).map(p => ({ ...p, rx: 90, rz: 0, ry: p.rz })), ...oct('N', 0, 29.6, 31, 8.5, 5).map(p => ({ ...p, rx: 90, rz: 0, ry: p.rz })),
  b('R', 0, 29, 10, 34, 10, 20, { tw: 1.2 }), ...[-1, 0, 1].map(i => b('N', i * 9, 34.4, 9, 3, 2, 13)), b('R', -62, -12, 15, 46, 46, 36, { tw: 0.7, td: 0.7, ry: 14 }), b('R', 60, -14, 11, 42, 44, 28, { tw: 0.7, td: 0.7, ry: -18 }),
  bone('R', [0, -20, 58], [6, -34, 96], 9, 0.3), b('M', -8, -8, 63, 32, 26, 5, { tw: 0.7, td: 0.7 }), b('M', -62, -10, 33, 34, 30, 5, { tw: 0.7, td: 0.7 }), b('M', 58, -10, 25, 28, 26, 5, { tw: 0.7, td: 0.7 }), b('M', 24, 24, 40, 10, 4, 24, { rx: 180, tw: 0.4 }),
  ...[0, 1, 2].flatMap(i => [bone('R', [66 + i * 17, 24, 9], [62 + i * 21, 39, 13], 12, 0.9), bone('R', [62 + i * 21, 38, 13], [59 + i * 23, 53, 3], 10.5, 0.6)]), b('R', 84, 16, 7, 50, 24, 14, { tw: 0.8, td: 0.7 }), bone('R', [60, 14, 8], [42, 30, 4], 11, 0.7)
];
export const rocks = [], props = [];
const grown = []; let sow = null; /* 풀은 처음 볼 때 심음 */
export const blades = () => { if (sow) { const f = sow; sow = null; f(); } return grown; };
export { bend, gap };
/* 뜰을 지음. 벽의 자리와 충돌은 곧바로 정하고, 오래 걸리는 땅의 그림과 풀은 처음 쓸 때 만듦
   돌려주는 것: width, height, bare(그림자를 칠하기 전의 땅. ImageData), row(Y) 한 줄만 칠한 땅의 점들, plain() 옛 그림(빛을 껐을 때)의 캔버스 */
export function build16(MW, MH, MAP) {
  const SC = 0.93, MX = MW / 2, MY = MH / 2, PW = MW, PH = Math.round(MH * KY), dry = new Uint8Array(PW * PH);
  let img = null, D = null, left = PH; const done = new Uint8Array(PH), G = ['#555b36', '#61683e', '#6d7446', '#7a804e'].map(rgb), ST = ['#77765f', '#828069', '#8d8a72'].map(rgb), CUT = rgb('#4e5138'), TOP = ['#8f8b74', '#a39d82', '#b8b08e'].map(rgb), FR = ['#565447', '#626051', '#6b695a'].map(rgb), MOSS = rgb('#69753d');
  const roads = [-0.56, 0.5].map(a => [cos(a), sin(a)]);
  const set = (i, c, k) => { i *= 4; D[i] = c[0] * k; D[i + 1] = c[1] * k; D[i + 2] = c[2] * k; D[i + 3] = 255; };
  function paint(Y) {
    if (done[Y]) return; done[Y] = 1; left--; if (!img) { img = new ImageData(PW, PH); D = img.data; }
    let n = 0, speck = 0; /* 두 점마다 한 번 구함 */
    for (let x = 0; x < PW; x++) {
      const y = Y / 0.6, i = Y * PW + x;
      if (!(x & 1)) { n = noise(x / 60, y / 60) * 0.65 + noise(x / 15 + 9, y / 15) * 0.35; speck = (hash(x >> 1, Y) - 0.5) * 0.16; }
      const side = x < 26 || x >= PW - 26, low = Y >= PH - 20;
      if (Y < 56 || side || low) {
        const face = Y >= 26 && Y < 56 && !side, A = side ? Y : x, B = side ? x % 26 : low ? Y - PH + 20 : face ? Y - 26 : Y, row = Math.floor(B / 15), q = (A + row * 17) % 34, cc = Math.floor((A + row * 17) / 34), h = hash(cc, row + (face ? 9 : 0) + (side ? 40 : 0));
        dry[i] = 1; set(i, !face && noise(x / 22, Y / 9) > 0.6 ? MOSS : (face ? FR : TOP)[Math.floor(h * 3)], q < 1.5 || B % 15 < 1.5 ? 0.62 : 1); continue;
      }
      const w = n + speck; set(i, G[w < 0.33 ? 0 : w < 0.52 ? 1 : w < 0.7 ? 2 : 3], Y < 74 ? 0.72 : 1);
      const dx = x - MX, dy = y - MY, r = Math.hypot(dx, dy); let a = 0, c = 0, p = 0, q = 0, keep = false, carve = false;
      if (r < 128) {
        const rg = Math.floor(r / 21.4), m = Math.max(1, rg * 6), t = (Math.atan2(dy, dx) / TAU + 1 + rg * 0.031) * m; a = rg + 50; c = Math.floor(t) % m;
        p = r - rg * 21.4; q = (t - Math.floor(t)) * TAU * r / m; keep = hash(a, c) > 0.12 + (n - 0.42) * 1.5 + (r > 107 ? 0.22 : 0);
        const lens = 34 * (1 - (dx / 62) ** 2);
        carve = Math.abs(r - 96) < 2.2 || r < 9 || Math.abs(r - 20) < 2 || r > 22 && Math.abs(Math.abs(dy) - lens) < 2.6 && Math.abs(dx) < 64 || r > 99 && r < 105 && c % 3 === 0;
      } else for (let k = 0; k < 2 && !keep; k++) {
        const [ca, sa] = roads[k], v = -dx * sa + dy * ca;
        if (Math.abs(v) > 62) continue;
        const row = Math.floor(v / 20), s = dx * ca + dy * sa + row * 12.7; c = Math.floor(s / 28); a = row + k * 30; p = v - row * 20; q = s - c * 28;
        keep = hash(a, c) > 0.2 + (v / 62) ** 2 * 0.45 + (n - 0.45) * 1.4;
      }
      if (!keep) continue;
      dry[i] = 1;
      if (p < 1.8 || q < 1.5) { set(i, G[0], 0.86); continue; }
      if (noise(x / 7 + 40, y / 7) > 0.8) { set(i, G[1], 1); continue; }
      set(i, carve ? CUT : ST[Math.floor(hash(a + 3, c) * 3)], p < 3.6 || q < 2.8 ? 1.12 : 0.96 + hash(x, Y) * 0.07);
    }
  }
  const whole = () => { for (let Y = 0; left && Y < PH; Y++) paint(Y); return img; };
  let bg = null, g0 = null; const canvas = () => { if (!bg) { bg = pane(PW, PH); g0 = bg.getContext('2d'); g0.putImageData(whole(), 0, 0); } return bg; };
  /* 빛의 단계를 껐을 때의 벽 그림과 땅의 그림자. 처음 끌 때 한 번만 구움 */
  let flat = false;
  const plain = () => {
    if (flat) return bg; flat = true; canvas();
    for (const b of props) {
      const { w, h, model: m } = b, B = Buffer3(w, h), sheet = im => { const c = pane(w, h); c.getContext('2d').putImageData(im, 0, 0); return c; };
      B.clear(); B.add(m.parts, m.gx, m.gy / KY, m.yaw); const [l, d] = B.finish(false); b.img = sheet(l); g0.drawImage(sheet(d), b.x, b.y);
    }
    return bg;
  };
  /* 빛을 껐을 때의 그림(img)은 처음 볼 때 구움 */
  const add = o => props.push(Object.defineProperty(o, 'img', { get() { if (!o.pic) plain(); return o.pic; }, set(v) { o.pic = v; } }));
  /* 모양 하나를 구워 놓고, 세로로 잘라 앞뒤를 가림. boxes가 충돌 범위 */
  function prop(x, y, w, h, gx, gy, yaw, parts, tall, boxes) {
    const a = rad(yaw), c = cos(a), s = sin(a);
    parts = put(parts); const model = { parts, gx, gy, yaw: a, at: [x, y] }; /* 빛이 다시 칠할 때 씀 */
    const X = Math.round(x - gx), Y = Math.round(y * KY - gy);
    if (!boxes) { add({ model, x: X, y: Y, w, h, tall: 0, a: 1, own: [], key: () => y }); return; }
    const own = boxes.map(([u, v, hw, hd, rr = 0]) => ({ x: x + (u * c - v * s) * SC, y: y + (u * s + v * c) * SC, hw: hw * SC, hd: hd * SC, rr: rr * SC, c, s }));
    rocks.push(...own);
    const key = X => { let best = null, far = 1e9; for (const b of own) { const e = b.hw * Math.abs(c), q = Math.max(-e, Math.min(e, X - b.x)), o = Math.max(0, Math.abs(X - b.x) - e - b.hd * Math.abs(s) - b.rr), yy = b.y + q * s / c; if (o < far || o === far && yy > best) { far = o; best = yy; } } return best; };
    add({ model, x: X, y: Y, w, h, tall, a: 1, own, key });
  }
  const wall = (x, y, yaw, n, seed) => prop(x, y, n * 24 + 90, n * 17 + 150, n * 12 + 30, n * 8 + 90, yaw, [...wallParts(n, seed, 4), ...rubble(5, seed + 5, n * 22, 60)], 66, [[2, 0, n * 11.5 + 2, 11.5]]);
  const post = (x, y, h, seed) => prop(x, y, 170, h * 20 + 110, 60, h * 20 + 70, 20 + seed * 9, [...column(h, seed), ...rubble(3, seed + 21, 80, 60)], h * 18, [[0, 0, 5, 5, 13]]);
  const log = (x, y, yaw, seed) => prop(x, y, 230, 130, 100, 80, yaw, [...[0, 1, 2, 3].flatMap(i => oct('S', (i - 1.5) * 27 + (i === 3 ? 9 : 0), i === 3 ? 7 : 0, 12, 13, 25, 1)), b('M', -14, 0, 24, 44, 14, 3.4, { tw: 0.8, td: 0.6 }), ...rubble(5, seed, 150, 60)], 20, [[4, 1, 59, 13]]);
  const sleeper = (x, y, yaw) => prop(x, y, 340, 250, 150, 165, yaw, giant, 64, [[0, -3, 84, 32], [78, 24, 31, 29]]);
  for (const o of MAP.walls) wall(o.x, o.y, o.angle, o.length, o.look);
  for (const o of MAP.columns) post(o.x, o.y, o.height, o.look);
  for (const o of MAP.logs) log(o.x, o.y, o.angle, o.look);
  for (const o of MAP.giants) sleeper(o.x, o.y, o.angle);
  for (let i = 0; i < MAP.pebbles; i++) { const x = 70 + hash(i, 61) * (MW - 140), y = 150 + hash(i, 62) * (MH - 230); if (Math.hypot(x - MX, y - MY) > 140 && rocks.every(b => gap(b, x, y) > 30)) prop(x, y, 110, 70, 50, 42, 0, rubble(2 + i % 4, 40 + i * 7, 60, 40), 0); }
  sow = () => { if (MAP.grass) whole(); for (let i = 0; i < MAP.grass; i++) { const x = 30 + Math.floor(hash(i, 1) * (MW - 60)), y = 100 + hash(i, 2) * (MH - 150); if (dry[Math.floor(y * KY) * PW + x] && hash(i, 5) < 0.9 || rocks.some(b => gap(b, x, y) < 3)) continue; grown.push({ x, y, Y: Math.round(y * KY), k: i % 9, bx: 0 }); } };
  return { width: PW, height: PH, get bare() { return whole(); }, row(Y) { paint(Y); return D; }, plain, getContext: (...a) => canvas().getContext(...a) };
}
/* 풀 한 포기를 눕는 정도별로 미리 그림 */
export const TW = 28, TH = 13, tufts = pane(TW * 17, TH * 9), tc = tufts.getContext('2d');
/* 뜰. 적의 그림(art/foe.js)과 나머지 모델(art/index.js)은 그 파일을 불러오면 여기에 더해짐 */
export const Ruin = { rocks, props, get blades() { return blades(); }, tufts, TW, TH, build: build16, gap, bend };
[['#454c2b', '#8a9155'], ['#4c5330', '#99a05f'], ['#424a2c', '#7f874c']].forEach((c, k) => { for (let s = 0; s < 3; s++) for (let q = 0; q < 17; q++) { const h = 5 + s * 2.3, w = q - 8, hh = Math.max(2, h - Math.abs(w) * 0.6); for (let j = -1; j < 2; j++) for (let z = 0; z < hh; z++) { const u = z / h; tc.fillStyle = u > 0.55 ? c[1] : c[0]; tc.fillRect(q * TW + 14 + Math.round(j * 2 + (j * 1.6 + w) * u * u), (k * 3 + s + 1) * TH - 1 - Math.floor(z), 1, 1); } } });
