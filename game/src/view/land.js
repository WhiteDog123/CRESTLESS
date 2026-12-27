/* 낮의 빛으로 다시 칠한 땅, 벽, 풀. 처음 쓸 때 한 번 굽고 계속 씀 */
import { RGB, cl, mix } from '../art/sprite.js';
import { hash, pane as plain } from '../art/shapes.js';
import { Raster, castInto, glows } from '../art/raster.js';
import { DATA, K } from '../core/config.js';
import { GROUND, ROCKS, Ruin } from '../core/state.js';
import { FULL, SHADE } from '../core/sun.js';
const { max, min, floor, round } = Math, SKY = DATA.look.sky;

export const pane = (w, h, o) => { const c = plain(w, h); c.x = c.getContext('2d', o); c.x.imageSmoothingEnabled = false; return c; };
export const PW = GROUND.width, PH = GROUND.height;
export { FULL, SHADE };
export const INK = mix([5, 6, 14], [20, 20, 42], cl(FULL[0] * 0.9)), DIM = SHADE.map((v, i) => min(1, v + SKY.sun[i] * 0.4));

/* 면의 색: 해를 보는 정도로 네 계단. 그늘 면은 하늘빛 */
const KEEP = [0.2, 0.55, 0.92, 1];
export function faceColor(f, sun = 1, lift = 0) {
  const [x, y, z] = SKY.dir, l = f.nx * x + f.ny * y + f.nz * z, n = l > 0.72 ? 3 : l > 0.36 ? 2 : l > 0.02 ? 1 : 0, C = RGB[f.m][n];
  if (glows(f.m)) return C;
  const q = KEEP[n] * sun, back = n < 2 ? 1.12 : 1; return C.map((v, i) => v * mix(min(1.35, (SHADE[i] + SKY.sun[i] * q) * back), 1, lift));
}
/* 앞이나 뒤에서 비추는 등불이 벽에 더하는 색. 불빛 지도가 어두운 만큼 두 배로 구워 둠 */
const BLACK = { ink: [0, 0, 0], dim: [0, 0, 0] };
const front = f => { const v = max(0, f.ny * 0.86 + f.nz * 0.25), q = v > 0.72 ? 1 : v > 0.4 ? 0.62 : v > 0.1 ? 0.3 : 0; return RGB[f.m][2].map(c => c * q * 2); };
const behind = f => { const q = f.nz > 0.8 ? 1 : 0; return RGB[f.m][2].map(c => c * q); };

/* 벽이 땅에 드리우는 그림자 */
let cast = null;
export function shadows() { if (cast) return cast; cast = new Uint8Array(PW * PH); for (const { model: m } of Ruin.props) castInto(cast, PW, PH, m.parts, ...m.at, m.yaw, SKY.long); return cast; }
/* 벽 하나의 [낮, 앞 등불, 뒤 등불] */
const rasters = new Map(), sheet = im => { const c = pane(im.width, im.height); c.x.putImageData(im, 0, 0); return c; };
export const rasterOf = (w, h) => { const k = w + 'x' + h; if (!rasters.has(k)) rasters.set(k, Raster(w, h)); return rasters.get(k); };
/* parts: 남은 돌(비우면 모두). scratch(점들): 낮의 그림에 금을 그음 */
export function bareProp(i, parts, scratch) {
  const { w, h, model: m } = Ruin.props[i], R = rasterOf(w, h); R.clear(); R.add(parts || m.parts, m.gx, m.gy / K, m.yaw);
  const day = R.finish(faceColor, { ink: INK, dim: DIM })[0]; if (scratch) scratch(day.data);
  return [sheet(day), sheet(R.finish(front, BLACK)[0]), sheet(R.finish(behind, BLACK)[0])];
}
/* 읽을 때 하나씩 만드는 목록 */
export function lazy(n, make) { const list = []; for (let i = 0; i < n; i++) Object.defineProperty(list, i, { configurable: true, enumerable: true, get() { const v = make(i); Object.defineProperty(list, i, { value: v, writable: true, configurable: true, enumerable: true }); return v; } }); return list; }
let done = null, worn = null;
/* 땅과 벽의 그림을 다른 벌로 바꿔 입힘. null 이면 원래 것(view/depth.js) */
export const wear = o => { worn = o; };
/* 부서진 벽(view/broken.js)이 쓰는 것: base 처음의 그림자, raw 그늘진 땅의 점, make 벽 하나를 다시 칠함, cook 이 줄까지 구움, patch 위에 덧댈 판
   lit 해가 닿는 땅, off 그늘진 땅, plain 등불을 받을 땅, mask 벽의 그림자, props 벽마다 [낮, 앞 등불, 뒤 등불] */
export function land() {
  if (worn) return worn; if (done) return done;
  const A = GROUND.bare.data, n = PW * PH, mask = shadows(), near = new Uint8Array(n), make = () => new ImageData(PW, PH), full = make(), low = make(), grey = make();
  for (const q of ROCKS) { /* 벽 밑은 조금 더 어둡게 */
    const r = q.hw + q.hd + q.rr + 26;
    for (let y = max(0, floor((q.y - r) * K)); y < min(PH, (q.y + r) * K); y++) for (let x = max(0, floor(q.x - r)); x < min(PW, q.x + r); x++) { const d = Ruin.gap(q, x, y / K); if (d < 24) near[y * PW + x] = max(near[y * PW + x], 255 * (1 - max(0, d) / 24)); }
  }
  const F = full.data, L = low.data, G = grey.data;
  for (let i = 0, j = 0; i < n; i++, j += 4) {
    const o = 1 - near[i] / 255 * 0.34, tone = (A[j] * 0.35 + A[j + 1] * 0.5 + A[j + 2] * 0.15) * 1.08;
    for (let c = 0; c < 3; c++) { const a = A[j + c]; L[j + c] = a * SHADE[c] * o; F[j + c] = mask[i] ? L[j + c] : a * FULL[c] * (1 - (1 - o) * 0.5); G[j + c] = (a + (tone - a) * 0.72) * 2; }
    F[j + 3] = L[j + 3] = G[j + 3] = 255;
  }
  return done = { lit: sheet(full), off: sheet(low), plain: sheet(grey), mask, base: mask, raw: L, make: bareProp, cook() {}, props: Ruin.props.map((_, i) => bareProp(i)) };
}

/* ---------- 풀: 색을 곱한 묶음을 필요할 때 만듦 ---------- */
const sheets = new Map(); let blades = null;
export function tufts(c) {
  const u = i => round(min(2, c[i]) * 20), key = u(0) << 16 | u(1) << 8 | u(2); let s = sheets.get(key); if (s) return s;
  const T = Ruin.tufts, v = [u(0), u(1), u(2)]; blades = blades || T.getContext('2d').getImageData(0, 0, T.width, T.height); if (sheets.size > 450) sheets.clear();
  const q = new ImageData(T.width, T.height), D = q.data, A = blades.data; for (let i = 0; i < D.length; i += 4) if (A[i + 3]) { for (let j = 0; j < 3; j++) D[i + j] = A[i + j] * v[j] / 20; D[i + 3] = 255; }
  s = pane(T.width, T.height); s.x.putImageData(q, 0, 0); sheets.set(key, s); return s;
}

/* ---------- 구름: 이어 붙는 무늬 하나를 여러 높이에서 잘라 둠 ---------- */
export const CW = 1024, CH = 768, STEPS = 20;
let field = null, sorted = null; const cuts = new Map();
function clouds() {
  if (field) return field; field = new Float32Array(CW * CH);
  const ease = u => u * u * (3 - 2 * u), per = (x, y, n) => { const X = floor(x), Y = floor(y), u = ease(x - X), v = ease(y - Y), h = (a, c) => hash((a % n + n) % n + 3, (c % n + n) % n + 8), p = h(X, Y), q = h(X, Y + 1); return p + (h(X + 1, Y) - p) * u + (q + (h(X + 1, Y + 1) - q) * u - p - (h(X + 1, Y) - p) * u) * v; };
  for (let y = 0; y < CH; y += 2) for (let x = 0; x < CW; x += 2) { const v = per(x / 256, y / 192, 4) * 0.6 + per(x / 128 + 0.4, y / 96, 8) * 0.27 + per(x / 42.667, y / 32, 24) * 0.13; for (const i of [0, 1, CW, CW + 1]) field[y * CW + x + i] = v; }
  sorted = Float32Array.from({ length: 4096 }, (_, i) => field[i * 193 % (CW * CH)]).sort(); return field;
}
/* k: 0에서 STEPS. 클수록 하늘을 많이 덮음 */
const height = k => k >= STEPS ? 9 : k <= 0 ? -9 : sorted[floor(k / STEPS * 4095)];
export const under = (x, y, k) => { const f = clouds(); return f[((y % CH + CH) % CH) * CW + (x % CW + CW) % CW] < height(k); };
export function cloudPic(k) {
  if (cuts.has(k)) return cuts.get(k);
  const f = clouds(), t = height(k), q = pane(CW, CH), im = q.x.createImageData(CW, CH), o = new Uint32Array(im.data.buffer);
  for (let y = 0, i = 0; y < CH; y++) for (let x = 0; x < CW; x++, i++) { const d = t - f[i]; if (d > 0.022 || d > 0 && (x >> 1) + (y >> 1) & 1) o[i] = 0xffffffff; }
  q.x.putImageData(im, 0, 0); cuts.set(k, q); return q;
}
