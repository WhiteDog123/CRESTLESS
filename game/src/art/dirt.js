/* 흙먼지, 파인 자국, 발자국의 도트 그림. 한 장에 모아 두고 자리만 돌려줌(kit/atlas.js) */
import { Atlas } from '../../kit/atlas.js';
import { KY as K } from './sprite.js';
import { hash } from './shapes.js';
const { cos, sin, hypot, abs, round, PI } = Math, { pic, sheet } = Atlas({ width: 512 });
const times = (n, f) => Array.from({ length: n }, (_, i) => f(i));

/* 흙먼지: [풀밭, 돌] → 크기 → 모양 → 흩어지는 정도 */
const DUST = [['#c6bc94', '#b0a57e', '#988d69', '#867c5c'], ['#ccc8b2', '#b7b39d', '#a09c87', '#8d8976']];
export const SIZES = [3, 5, 7, 9, 12, 15, 18, 22];
export const PUFF = DUST.map(col => SIZES.map((r, a) => times(3, v => times(4, f => {
  const n = r * 2 + 6, L = times(5, i => { const w = i * 1.257 + hash(v, a) * 6; return [n / 2 + cos(w) * r * 0.42, n / 2 + sin(w) * r * 0.34, r * (0.5 + hash(i, v + a * 3) * 0.2)]; }).concat([[n / 2, n / 2, r * 0.62]]);
  return pic(n, n, (X, Y) => {
    let d = 9, u = 0; for (const [lx, ly, lr] of L) { const q = hypot(X + 0.5 - lx, Y + 0.5 - ly) / lr; if (q < 1 && q < d) { d = q; u = ((X - lx) * -0.55 + (Y - ly) * -0.8) / lr; } } if (d > 1) return 0;
    const hole = hash(X >> 1, (Y >> 1) + v * 31) + ((X + Y) & 1) * 0.12; if (hole < f * 0.29 || d > 0.62 && ((X + Y) & 1 || hash(X, Y + v) < (d - 0.62) * 1.7)) return 0;
    const t = u * 0.45 + ((X - n / 2) * -0.5 + (Y - n / 2) * -0.86) / r * 0.75; return col[t > 0.34 ? 0 : t > -0.12 ? 1 : t > -0.55 ? 2 : 3];
  });
}))));
const DIM = ['#101814', 0.16], SWA = ['#b2a67c', 0.75], SWB = ['#8e8360', 0.75];
export const SHADOW = [6, 10, 16, 24].map(r => { const h = round(r * 1.1); return pic(r * 2, h, (X, Y) => hypot((X + 0.5 - r) / r, (Y + 0.5 - h / 2) / (h / 2)) < 1 ? DIM : 0); });
export const SWEPT = times(4, v => pic(34, 18, (X, Y) => { const d = hypot((X - 16.5) / 17, (Y - 8.5) / 9); return d < 1 && hash(X + v * 40, Y) > 0.72 + d * 0.24 ? hash(X, Y + v * 9) > 0.5 ? SWA : SWB : 0; }));
/* 풀밭의 골과 둔덕, 돌의 긁힘, 떨어진 흙 */
export const RUT = times(4, v => pic(13, 9, (X, Y) => { const d = hypot((X - 6) / 5, (Y - 4) / 3) + (hash(X + v * 17, Y) - 0.5) * 0.4; return d < 0.62 ? '#211c14' : d < 0.95 ? '#3a3020' : 0; }));
export const LIP = times(4, v => pic(19, 13, (X, Y) => { const d = hypot((X - 9) / 8.6, (Y - 6) / 5.6); return d < 1 && hash(X + v * 23, Y + 5) > 0.5 + d * 0.22 ? Y < 6 ? '#8f7d52' : '#5d5036' : 0; }));
export const CUT = times(4, v => pic(9, 6, (X, Y) => { const d = hypot((X - 4) / 4, (Y - 2.5) / 2.4) + (hash(X + v * 11, Y) - 0.5) * 0.5; return d < 0.6 ? '#2c2b2a' : d < 0.95 ? '#4c4a44' : 0; }));
export const CHIP = times(3, v => pic(4, 3, (X, Y) => hash(X + v * 5, Y) > 0.25 ? Y ? '#4a3e29' : '#7a6a45' : 0));
/* 발자국: 발끝이 갈라진 모양을 16방향으로 */
export const FOOT = times(16, d => {
  const a = d / 16 * 2 * PI, c = cos(a), s = sin(a);
  return pic(34, 24, (X, Y) => {
    const wx = X - 16.5, wy = (Y - 11.5) / K, u = wx * c + wy * s, v = wy * c - wx * s;
    const hit = (u0, v0) => { const p = u - u0, q = v - v0; return p > -8 && p < 3 && abs(q) < 4.6 || p >= 3 && p < 11 && abs(q) < 5.2 - (p - 3) * 0.42 && !(p > 6 && abs(q) < 0.9) || p <= -8 && p > -11 && abs(q) < 2.6; };
    if (hit(0, 0)) return hit(-0.9, 1.4) || hash(X, Y + d) > 0.9 ? '#2a2418' : '#171309';
    return hypot(u / 13.5, v / 8) < 1 && hash(X + d, Y) > 0.42 ? Y < 11 ? '#5a4d32' : '#a08d5e' : 0;
  });
});
/* 돌에 간 금 */
export const CRACK = times(6, v => {
  const on = new Set();
  for (let i = 0; i < 6; i++) { let a = i * 1.05 + hash(v, i), x = 20, y = 13; for (let k = 0; k < 7 + hash(i, v) * 9; k++) { x += cos(a) * 1.2; y += sin(a) * 1.2 * K; a += (hash(k + i * 9, v) - 0.5) * 1.1; const X = round(x), Y = round(y); on.add(Y * 40 + X); if (k < 4) on.add(Y * 40 + X + 1); } }
  return pic(40, 26, (X, Y) => on.has(Y * 40 + X) ? '#34332d' : 0);
});
/* 색을 곱한 한 장 */
export const dirtSheet = sheet;
