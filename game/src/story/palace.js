/* 시작 화면과 엔딩이 함께 쓰는 자리: 하늘, 무너진 왕궁, 풀밭. 때(노을, 새벽)마다 색과 해의 자리만 다름
   그림은 640x360 시안에 맞춘 좌표이고, frame()이 게임 화면 680x400 안에 놓음 */
import { dith } from '../art/palace.js';
import { hash, noise, pane } from '../art/shapes.js';
import { cl, rgb } from '../art/sprite.js';
import { H, W, dpr, g } from '../core/config.js';

export const VW = 640, VH = 360, OX = (W - VW) / 2, OY = H - VH, HZ = 292;
export { dith };
export const frame = (x, y) => { g.setTransform(dpr, 0, 0, dpr, 0, 0); g.imageSmoothingEnabled = false; g.translate(OX + x, OY + y); };

export const DUSK = {
  sky: ['#120f2e', '#1f1740', '#352050', '#54295c', '#7c3360', '#a83f58', '#cf5447', '#ea743c', '#f7983f', '#fdbc56', '#ffdc86'], planet: ['#2a1c4a', '#4c2c5e', '#8a4464', '#cf6f5a', '#f8b574'],
  sun: [590, HZ - 26], stone: ['#85434f', '#ffb163', '#40233f', '#e8804a'], hill: ['#3f2a33', '#241a24', '#f09a52'], grass: ['#1f1820', '#4d3a34', '#d98a4c'],
}, DAWN = {
  sky: ['#1b2750', '#2a3c70', '#40568d', '#5f74a6', '#8590ba', '#ada8c8', '#d3b9c8', '#f0c4b6', '#ffd2a4', '#ffe3ae', '#fff1cc'], planet: ['#33457a', '#4f6396', '#7f8cb5', '#b9b4cc', '#f8dfc8'],
  sun: [70, HZ - 8], stone: ['#8c86a8', '#ffdcb4', '#514d74', '#ffc592'], hill: ['#434c63', '#272d3d', '#ffd3a2'], grass: ['#252b3b', '#56627a', '#f3c79a'],
};
/* 배경 그림과 별의 자리 */
export function palace(o) {
  const px = 318, py = 172, pr = 25, ring = true, moon = [374, 140], [SX, SY] = o.sun, left = SX < VW / 2; /* 해가 있는 쪽의 가장자리만 빛남 */
  const bg = pane(W, H), g0 = bg.getContext('2d'), stars = [];
  const img = g0.createImageData(W, H), D = img.data, SKY = o.sky.map(rgb), PL = o.planet.map(rgb);
  const set = (x, y, c) => { const i = ((y + OY) * W + x + OX) * 4; D[i] = c[0]; D[i + 1] = c[1]; D[i + 2] = c[2]; D[i + 3] = 255; };
  for (let y = -OY; y < VH; y++) for (let x = -OX; x < VW + OX; x++) {
    const d = dith(x, y), v = Math.pow(cl(y / HZ), 1.3) * 8.3 + (noise(x / 90, y / 22) - 0.5) * 1.3 * cl(y / 160) + 3.2 * Math.exp(-Math.hypot((x - SX) / 150, (y - SY) / 62)), cloud = noise(x / 120 + 3, y / 7) * 0.7 + noise(x / 34, y / 4) * 0.3, sun = Math.hypot(x - SX, y - SY);
    /* 구름은 몸이 어둡고 해 쪽인 아랫면만 탐 */
    const inCloud = y > 95 && y < 262 && cloud > 0.6, under = inCloud && noise(x / 120 + 3, (y + 3) / 7) * 0.7 + noise(x / 34, (y + 3) / 4) * 0.3 < 0.6;
    set(x, y, SKY[Math.max(0, Math.min(10, Math.floor(v + d + (inCloud ? under ? 1.6 : -1.3 : 0))))]);
    if (sun < 31) set(x, y, sun < 27 + d * 3 ? [255, 244, 204] : [255, 220, 134]);
    const dx = (x - px) / pr, dy = (y - py) / pr, r = dx * dx + dy * dy;
    if (r < 1) { const z = Math.sqrt(1 - r), l = (left ? -dx : dx) * 0.62 + dy * 0.62 + z * 0.3 + (noise(x / 34 + dy * 2, y / 7) - 0.5) * 0.28; if (l > -0.12) set(x, y, PL[Math.max(0, Math.min(4, Math.floor(l * 4 + d)))]); else set(x, y, d > 0.8 ? PL[0] : SKY[1]); }
    /* 부서진 고리 */
    const u = (x - px) * 0.94 - (y - py) * 0.34, w = (x - px) * 0.34 + (y - py) * 0.94, q = Math.hypot(u, w * 5.2) / pr;
    if (ring && q > 1.42 && q < 1.86 && Math.abs(q - 1.62) > 0.03 && (w > 0 || r >= 1) && noise(u / 26 + 7, q * 14) > 0.3 && d < 0.72) set(x, y, PL[q > 1.62 ? 2 : 3]);
  }
  if (moon) for (let y = -9; y <= 9; y++) for (let x = -9; x <= 9; x++) if (x * x + y * y < 64) set(moon[0] + x, moon[1] + y, PL[Math.max(0, Math.min(4, Math.floor(1.6 + (x + y) * 0.2 + dith(x + 20, y + 20))))]);
  g0.putImageData(img, 0, 0); g0.translate(OX, OY);
  for (let i = 0; i < 230; i++) { const x = Math.floor(hash(i, 1) * VW), y = Math.floor(Math.pow(hash(i, 2), 1.5) * 135); if (Math.hypot(x - px, y - py) > pr + 3) stars.push([x, y, hash(i, 3)]); }
  for (let i = 0; i < 60; i++) stars.push([Math.floor(hash(i, 4) * W) - OX, Math.floor(hash(i, 5) * OY) - OY, hash(i, 6)]);
  /* 무너진 왕궁의 그림자. 뒤쪽부터 두 겹 */
  const box = (x, y, w, h, c) => { g0.fillStyle = c; g0.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const [far, farL, mid, midL] = o.stone, B = HZ + 6;
  /* 줄지은 기둥과 아치. n칸 중 broken에 든 칸은 지붕이 없음 */
  const arcade = (x, n, gap, h, w, c, l, broken) => { for (let k = 0; k <= n; k++) { const a = x + k * gap, cut = broken.includes(k) ? h * (0.35 + 0.4 * hash(k, x)) : 0, H = h - cut; for (let q = 0; q < w; q++) { const e = cut ? hash(q, k + x) * 6 : 0; box(a + q, B - H + e, 1, H, c); } box(left ? a : a + w - 1, B - H + (cut ? 5 : 0), 1, H, l); box(a - 2, B - 4, w + 4, 5, c); if (!cut) box(a - 2, B - h, w + 4, 4, c);
    if (k < n && !cut && !broken.includes(k + 1)) for (let q = w; q < gap; q++) { const u = (q - w + 0.5) / (gap - w) * 2 - 1, arch = Math.sqrt(1 - u * u) * (gap - w) * 0.5; box(a + q, B - h - 12, 1, 12 + (gap - w) * 0.5 - arch, c); } if (!cut) { box(a - 1, B - h - 12, w + 2, 12, c); box(a - 2, B - h - 15, gap * (k < n && !broken.includes(k + 1) ? 1 : 0) + w + 4, 3, c); } } };
  arcade(6, 6, 30, 62, 8, far, farL, [2, 3]); arcade(250, 5, 30, 74, 8, far, farL, [1]); arcade(560, 3, 28, 66, 8, far, farL, [2]);
  /* 정문: 양쪽 둥근 탑과 무너진 삼각 지붕 */
  const keep = (x, w, h, roof, seed) => { box(x, B - h, w, h, mid); box(left ? x : x + w - 2, B - h, 2, h, midL); box(x - 3, B - h, w + 6, 5, mid); if (roof) for (let y = 0; y < 34; y++) { const q = (w / 2 + 3) * Math.cos(y / 34 * Math.PI / 2); box(x + w / 2 - q, B - h - y, q * 2, 1, mid); box(left ? x + w / 2 - q : x + w / 2 + q - 2, B - h - y, 2, 1, midL); } else for (let q = 0; q < w; q += 3) { const z = hash(q, seed) * 16; box(x + q, B - h - z, 3, z, mid); } box(x + w / 2 - 2, B - h + 16, 4, 12, far); };
  box(420, B - 104, 110, 104, mid);
  for (let q = 0; q < 122; q++) { const z = 40 * (1 - Math.abs(q - 61) / 61), cut = q > 74 && q < 100 ? 10 + hash(Math.floor(q / 3), 2) * 14 : 0; box(414 + q, B - 104 - Math.max(0, z - cut), 1, Math.max(0, z - cut) + 1, mid); if ((left ? q < 61 : q > 61) && z > cut) box(414 + q, B - 104 - z + cut, 1, 2, midL); }
  keep(396, 26, 112, true, 3); keep(528, 26, 78, false, 9);
  for (let y = -34; y <= 34; y++) for (let x = -34; x <= 34; x++) { const r = Math.hypot(x, y), e = Math.abs(y) - 14 * (1 - (x / 26) ** 2), a = r > 30.5 && r < 33 || Math.abs(x) < 27 && Math.abs(e) < 1.3 || r < 8.5 && r > 5.5; if (a && !(x > 12 && y < -14) && hash(x + 50, y + 50) > 0.08) box(475 + x, B - 72 + y, 1, 1, midL); }
  for (let q = 0; q < 26; q++) { const u = (q + 0.5) / 13 - 1, z = 20 + Math.sqrt(1 - u * u) * 12; box(462 + q, B - z, 1, z, far); }
  arcade(332, 2, 32, 48, 10, mid, midL, [0, 1]); arcade(574, 1, 34, 56, 10, mid, midL, [1]);
  /* 언덕 */
  for (let x = -OX; x < VW + OX; x++) { const y = HZ + 3 + noise(x / 60, 3) * 8 + noise(x / 11, 5) * 2; box(x, y, 1, VH, o.hill[0]); const z = HZ + 23 + noise(x / 90 + 4, 8) * 11 + noise(x / 9, 9) * 2; box(x, z, 1, VH, o.hill[1]); if (hash(x, 1) > 0.45) box(x, y, 1, 1, o.hill[2]); }
  return [bg, stars];
}
const blades = Array.from({ length: 552 }, (_, i) => ({ x: i < 520 ? hash(i, 21) * VW : i % 2 ? -hash(i, 21) * OX : VW + hash(i, 21) * OX, y: HZ + 20 + hash(i, 22) * 50, h: 9 + hash(i, 23) * 20, k: hash(i, 24) })).sort((a, b) => a.y - b.y);
/* 아래쪽 a부터 b까지의 풀. lean(풀): 끝이 기우는 정도, squat: 기운 만큼 낮아짐 */
export function grass(a, b, [low, mid, tip], lean, squat = 0) {
  for (const o of blades) {
    if (o.y < a || o.y >= b) continue;
    const w = lean(o), high = squat ? Math.max(3, o.h - Math.abs(w) * squat) : o.h, Y = Math.round(o.y); let z0 = 0, x0 = Math.round(o.x), c0 = low, w0 = 2;
    for (let z = 1; z <= high + 1; z++) {
      const u = z / high, x = Math.round(o.x + w * u * u * 1.6), c = u > 0.72 && o.k > 0.35 ? tip : u > 0.4 ? mid : low, wide = u > 0.6 ? 1 : 2;
      if (x === x0 && c === c0 && wide === w0 && z < high) continue;
      g.fillStyle = c0; g.fillRect(x0, Y - z + 1, w0, z - z0); if (z >= high) break; z0 = z; x0 = x; c0 = c; w0 = wide;
    }
  }
}
