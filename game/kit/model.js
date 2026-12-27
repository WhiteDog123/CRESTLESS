/* 상자를 이어 만드는 모델. 상자 하나는 { m 재료, x y z 가운데, w d h 크기, tw td 위쪽의 좁아짐, ox oy 위쪽의 밀림, rx ry rz 기울기(도) }
   put 으로 관절(자리와 회전)에 얹은 뒤 raster.js 로 그림. 앞은 y 가 큰 쪽, 위는 z 가 큰 쪽 */
import { deg, rad } from './math.js';

export const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
export const b = (m, x, y, z, w, d, h, o = {}) => ({ m, x, y, z, w, d, h, tw: 1, td: 1, ox: 0, oy: 0, rx: 0, ry: 0, rz: 0, ...o });
export const both = f => [...f(1), ...f(-1)];
export const rot = (p, q, a) => { const c = Math.cos(a), s = Math.sin(a); return [p * c - q * s, p * s + q * c]; };
export function turner(rx, ry, rz) {
  const cx = Math.cos(rad(rx)), sx = Math.sin(rad(rx)), cy = Math.cos(rad(ry)), sy = Math.sin(rad(ry)), cz = Math.cos(rad(rz)), sz = Math.sin(rad(rz));
  return ([x, y, z]) => { const Y = y * cx - z * sx, Z = y * sx + z * cx, X = Z * sy + x * cy; return [X * cz - Y * sz, X * sz + Y * cz, Z * cy - x * sy]; };
}
/* 같은 각도로 여러 점을 돌릴 때는 turner: 삼각함수를 한 번만 구해 둠. rx, ry, rz 는 도 */
export const spin = (v, rx, ry, rz) => turner(rx, ry, rz)(v);
export const add3 = (a, c) => a.map((t, i) => t + c[i]);
/* 관절 f 위의 한 점 */
export const at = (f, p) => add3(f.o, spin(p, ...f.r));
export const hinge = (m, x, y, z, w, d, L, rx, ry, o = {}) => { const q = spin([0, 0, -L / 2], rx, ry, 0); return b(m, x + q[0], y + q[1], z + q[2], w, d, L, { rx, ry, ...o }); };
export const still = v => v, F0 = { o: [0, 0, 0], r: [0, 0, 0] };
/* 상자들을 관절에 얹음. fin 은 다 놓은 뒤 점마다 거치는 것(몸 전체를 기울일 때) */
export const put = (list, f = F0, fin = still) => list.map(p => ({ ...p, f, fin }));
/* 두 점을 잇는 막대, 네 상자를 겹친 팔각 기둥(axis 면 가로로 누움) */
export const bone = (m, A, B, w, tw = 1, d = w) => { const v = B.map((t, i) => t - A[i]), L = Math.hypot(...v); return b(m, ...A.map((t, i) => t + v[i] / 2), w, d, L, { rx: deg(Math.acos(v[2] / L)), rz: deg(Math.atan2(v[0], -v[1])), tw, td: tw }); };
export const oct = (m, x, y, z, r, h, axis) => { const { cos, sin, PI } = Math; return [0, 1, 2, 3].map(k => axis ? b(m, x, y, z, h, 2 * r * cos(PI / 8), 2 * r * sin(PI / 8), { rx: k * 45 }) : b(m, x, y, z, 2 * r * cos(PI / 8), 2 * r * sin(PI / 8), h, { rz: k * 45 })); };
const SIDES = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
export function corners(p) {
  const v = [], own = turner(p.rx, p.ry, p.rz), all = turner(...p.f.r), o = p.f.o, q = [0, 0, 0];
  for (let top = 0; top < 2; top++) for (const [sx, sy] of SIDES) {
    q[0] = sx * p.w / 2 * (top ? p.tw : 1) + (top ? p.ox : 0); q[1] = sy * p.d / 2 * (top ? p.td : 1) + (top ? p.oy : 0); q[2] = (top ? 1 : -1) * p.h / 2;
    const a = own(q); a[0] += p.x; a[1] += p.y; a[2] += p.z; const c = all(a); c[0] += o[0]; c[1] += o[1]; c[2] += o[2]; v.push(c);
  }
  return v;
}
export const FACES = [[4, 5, 6, 7], [3, 2, 6, 7], [1, 0, 4, 5], [0, 3, 7, 4], [2, 1, 5, 6], [0, 1, 2, 3]];
/* 화면에 놓은 꼭짓점 여덟. size: 모델에 곱하는 크기 */
export function verts(p, px, py, yaw, size = 0.93) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  return corners(p).map(a => { const q = p.fin(a), x = q[0] * size, y = q[1] * size; return [x * c - y * s + px, x * s + y * c + py, q[2] * size]; });
}
