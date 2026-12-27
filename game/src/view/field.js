/* 뜰의 자리마다의 성질과 풀 심기. 벽까지의 거리, 가운데의 고요함, 풀의 무성함, 닳음을 재고 그에 맞춰 풀을 심음
   그리기는 view/depth.js. 여기서는 그리지 않으므로 사벨(fx/saber.js)이 벨 풀을 찾을 때도 부름 */
import { cl, smooth } from '../art/sprite.js';
import { hash } from '../art/shapes.js';
import { DATA, K, MH, MW } from '../core/config.js';
import { GROUND, ROCKS, Ruin } from '../core/state.js';

const { width: PW, height: PH } = GROUND, { abs, cos, floor, hypot, max, min, round, sin } = Math, Q = DATA.look.depth, MX = MW / 2, MY = MH / 2;
export const ss = (a, c, v) => smooth((v - a) / (c - a));
/* 이어 붙는 표에서 읽는 빠른 얼룩무늬 0..1 */
let tile = null;
export const n2 = (x, y) => { const X = floor(x), Y = floor(y); let u = x - X, v = y - Y; u *= u * (3 - 2 * u); v *= v * (3 - 2 * v); const a = X & 255, c = a + 1 & 255, d = (Y & 255) << 8, e = (Y + 1 & 255) << 8, p = tile[d + a], q = tile[e + a]; return p + (tile[d + c] - p) * u + (q + (tile[e + c] - q) * u - p - (tile[d + c] - p) * u) * v; };

/* ---------- 땅의 성질. 세 점마다 재어 두고 사이는 이어서 씀 ---------- */
export const [KX, KYY, YAW] = Q.king;
const CA = cos(YAW), SA = sin(YAW);
export const lying = (x, y) => { const dx = x - KX, dy = y - KYY; return [dx * CA + dy * SA, dy * CA - dx * SA]; };
const kingAt = (x, y) => { const [u, v] = lying(x, y); return hypot(max(0, abs(u) - 92), v) / 62; }; /* 1보다 작으면 석상의 자리 */
const roomAt = (x, y) => { let d = 200; for (const r of ROCKS) if (abs(r.x - x) + abs(r.y - y) < 330) d = min(d, Ruin.gap(r, x, y)); return d; }; /* 벽까지의 거리 */
const calmAt = (x, y) => ss(Q.calm[1], Q.calm[0], hypot((x - MX) * 0.9, y - MY)); /* 싸움이 잦은 가운데 */
/* 풀의 무성함 0..1 */
function lushAt(x, y, room, calm) {
  const w = (n2(x / 46 + 3, y / 46) - 0.5) * 46 + (n2(x / 17, y / 17 + 9) - 0.5) * 18, near = 1.12 - (room + w * (1 - calm * 0.4)) / (84 - calm * 32), rim = 1.05 - (min(x - 26, MW - 26 - x, MH - 34 - y) + w * 1.4) / 120, top = 0.62 - (y - 124 + w) / 170;
  const isle = ss(0.6, 0.72, n2(x / 150 + 20, y / 150) + w * 0.0016) * 0.66 * (1 - calm);
  return cl(max(min(near, y < 330 ? 0.7 : 1), rim * ss(90, 330, y), top, isle * ss(260, 420, y), 1.15 - max(0, kingAt(x, y) - 0.6) * 0.8));
}
const wornAt = (x, y) => n2(x / 190 + 7, y / 150 + 31) * 0.62 + n2(x / 44, y / 38) * 0.38;
export const FS = 3, FW = floor(PW / FS) + 2;
const FH = floor(PH / FS) + 2;
export let F = null; /* 벽까지, 가운데, 무성함, 닳음 */
export function fieldRow(r) {
  if (F.done[r]) return; F.done[r] = 1;
  for (let c = 0, i = r * FW; c < FW; c++, i++) { const x = c * FS, y = r * FS / K; F.room[i] = roomAt(x, y); F.calm[i] = calmAt(x, y); F.lush[i] = lushAt(x, y, F.room[i], F.calm[i]); F.worn[i] = wornAt(x, y); }
}

/* 표를 펴고 치움 */
export function openField() {
  tile = Float32Array.from({ length: 65536 }, (_, i) => hash(i & 255, (i >> 8) + 900)); const make = () => new Float32Array(FW * FH);
  F = { done: new Uint8Array(FH), room: make(), calm: make(), lush: make(), worn: make() };
}
export const closeField = () => { F = null; };

/* ---------- 풀 심기. 줄마다 [흔들리는 풀, 땅에 함께 구워 두는 풀] ---------- */
export const ST = 13, ROWS = Math.ceil((MH - 150) / ST);
const planted = [];
/* fresh: 이번에 새로 심었는지만 알려 줌 */
export const grownRow = (r, fresh) => fresh ? !planted[r] && !!grownRow(r) : planted[r] || (planted[r] = plant(r));
const bare = (x, y) => { const [u, v] = lying(x, y - 10), w = (n2(x / 15, y / 15) - 0.5) * 34; return u > -136 && u < 34 + w && v > -46 + w * 0.6 && v < 56 + w * 0.5 ? u < -56 ? 2 : 1 : 0; }; /* 석상의 드러난 곳: 1 몸, 2 얼굴 */
function plant(gy) {
  const live = [], flat = [], A = GROUND.bare.data;
  for (let gx = 0; gx * ST < MW - 60; gx++) {
    const n = gy * 211 + gx, x = 30 + gx * ST + hash(n, 1) * ST, y = 98 + gy * ST + hash(n, 2) * ST; if (y > MH - 36 || x > MW - 30) continue; const room = roomAt(x, y); if (room < 3) continue;
    const d = lushAt(x, y, room, calmAt(x, y)), v = hash(n, 3), i = (floor(y * K) * PW + floor(x)) * 4, green = A[i + 2] < A[i] * 0.72, high = ss(420, 240, y), u = hash(n, 4), show = bare(x, y);
    if (v > (green ? d < 0.3 ? 0.05 + d * 0.5 + (wornAt(x, y) < 0.49 ? 0.1 : 0) : 0.16 + d * 0.9 : d * 0.55 - 0.1) || show && (show > 1 || hash(n, 6) > 0.12)) continue;
    const bloom = high < 0.3 && kingAt(x, y) > 1.1 && n2(x / 70 + 60, y / 70 + 12) > 0.58, hue = n2(x / 110, y / 110 + 80) > 0.5 ? 13 : 12; let k;
    if (d > 0.72 && high < 0.5) k = bloom && u < 0.24 ? hue : u < 0.62 ? 6 + floor(u * 4.8) : u < 0.8 ? 9 : u < 0.92 ? 10 : 3; else if (d > 0.42) k = bloom && u < 0.2 ? hue : u < 0.8 ? 3 + floor(u * 3.7) : high < 0.5 ? 6 : 4; else k = floor(u * 2.99);
    const q = { x, y, Y: round(y * K), k, bx: 0, low: 0, n, im: null, seen: 0, glow: 0 }; (y < 250 || d > 0.42 && k < 10 && hash(n, 7) < Q.flat ? flat : live).push(q);
  }
  return [live, flat];
}
/* (x, y) 둘레의 흔들리는 풀. 사벨이 벨 것을 찾을 때 */
export function around(x, y, r) { const out = []; for (let i = max(0, floor((y - r - 98) / ST) - 1), e = min(ROWS - 1, floor((y + r - 98) / ST)); i <= e; i++) for (const q of grownRow(i)[0]) if (abs(q.x - x) < r && abs(q.y - y) < r) out.push(q); return out; }
