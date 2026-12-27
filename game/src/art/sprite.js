/* 이 게임의 색표와 그림판의 크기. 셈과 상자 모델은 kit/ 의 것을 그대로 내보냄 */
import { b, rgb } from '../../kit/model.js';

export { TAU, cl, deg, fast, mix, rad, smooth, snap, wrap } from '../../kit/math.js';
export { FACES, add3, at, b, both, corners, hinge, rgb, rot, spin, turner, verts } from '../../kit/model.js';
export const KY = 0.6, KZ = 0.8, LX = -0.55, LY = 0.35, LZ = 0.76;
const RAMP = {
  Y: ['#5c140c', '#a82a12', '#e2521c', '#ff8a3c'], U: ['#b8330f', '#ec5a1c', '#ff8f3d', '#ffc27a'], Z: ['#100e12', '#1f1b1f', '#352c2d', '#56423c'], e: ['#8a1c10', '#a82a16', '#c23a1e', '#dc5a34'], i: ['#c23a1e', '#e2521c', '#ff7a3a', '#ffa86a'],
  K: ['#2a2934', '#484754', '#706f7b', '#9897a0'],
  V: ['#2c2456', '#4d4197', '#7f77dd', '#b3adf0'], O: ['#5e2512', '#a5471f', '#d85a30', '#f29a72'], N: ['#15161f', '#262833', '#3b3e4b', '#595d6b'],
  X: ['#b7a5ff', '#b7a5ff', '#c9bcff', '#e4dcff'], J: ['#ff9a5c', '#ff9a5c', '#ffb27a', '#ffd3ae'],
  S: ['#4b4a3f', '#6b695a', '#8f8b74', '#b8b08e'], M: ['#374023', '#4d5930', '#69753d', '#8c9450'], R: ['#2f3a37', '#455450', '#5e6f67', '#86937f'],
  W: ['#5b6cae', '#a3b3e0', '#e6ebf7', '#ffffff'], D: ['#171a2e', '#262b47', '#3d4468', '#5f6891'],
  B: ['#16275e', '#2347a0', '#3a6fd8', '#6fa4f5'],
  G: ['#f2a72c', '#f2a72c', '#ffd566', '#fff0b8'], E: ['#8feaf2', '#8feaf2', '#8feaf2', '#d8fbff'], Q: ['#e58fb4', '#e58fb4', '#f0aac8', '#f7c6da'],
  C: ['#5fe3ea', '#5fe3ea', '#b5fbff', '#e8ffff'], F: ['#4aa8ff', '#4aa8ff', '#7cc4ff', '#a8dcff'], H: ['#ffffff', '#ffffff', '#ffffff', '#ffffff'],
  T: ['#8feaf2', '#8feaf2', '#8feaf2', '#8feaf2'],
  I: ['#ffffff', '#ffffff', '#ffffff', '#ffffff'],
  P: ['#f7a8c8', '#f7a8c8', '#ffd9e8', '#ffffff'],
  L: ['#60aaff', '#95c6ff', '#cae3ff', '#ffffff'] /* 사벨: P 옛 색, L 흰색과 파랑 */
};
export const RGB = Object.fromEntries(Object.entries(RAMP).map(([k, v]) => [k, v.map(rgb)])), INKC = rgb('#14142a');
export const flame = (x, y, z, w, L, gold) => [b(gold ? 'G' : 'F', x, y, z - L / 2, w * 0.1, w * 0.1, L, { tw: 10, td: 10 }), b('H', x, y - 0.5, z - L * 0.28, w * 0.1, w * 0.1, L * 0.56, { tw: 6, td: 6 })];
export const bone3 = (m, A, B, w) => { const v = B.map((t, i) => t - A[i]), L = Math.hypot(...v); return b(m, ...A.map((t, i) => t + v[i] / 2), w, w, L, { rx: Math.acos(v[2] / L) * 180 / Math.PI, rz: Math.atan2(v[0], -v[1]) * 180 / Math.PI, tw: 0.2, td: 0.2 }); };
export const N = 176, CX = 88, GY = 122;
export const tz = (v, d) => [v[0], v[1], v[2] + d], lim2 = (v, m) => Math.max(-m, Math.min(m, v));
