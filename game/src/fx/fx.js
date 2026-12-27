import { Hero } from '../art/knight.js';
import { TAU } from '../core/config.js';
import { S } from '../core/state.js';

export const kick = (shake, stop) => { S.shake = Math.max(S.shake, shake); S.stop = Math.max(S.stop, stop); };
/* old: 이 단계가 켜져 있으면 새 그림이 대신하므로 그리지 않음. as: [단계, 색] 켜져 있으면 c 대신 쓰는 색 */
export const ring = (x, y, r, c, w = 4, old, as) => S.rings.push({ x, y, r, c, w, t: 0.25, old, as: as && as[0], alt: as && as[1] });
/* as: [단계, 색, 색] 이 단계가 켜져 있으면 c 대신 두 색을 번갈아 씀. old: ring 과 같음 */
export function burst(x, y, z, n, c, v = 200, as, old) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * TAU, s = v * (0.3 + Math.random());
    S.bits.push({ x, y, z, vx: Math.cos(a) * s, vy: Math.sin(a) * s, vz: 60 + Math.random() * 160, c, t: 0.25 + Math.random() * 0.3, s: 2 + Math.random() * 4, as: as && as[0], alt: as && as[1 + i % 2], old });
  }
}
export function spark(e, n, old) {
  const c = Math.cos(e.face), s = Math.sin(e.face);
  for (let i = 0; i < n; i++) { const q = (Math.random() - 0.5) * 1.1, v = 150 + Math.random() * 190; S.bits.push({ x: e.x - c * 10, y: e.y - s * 10, z: 3, vx: -(c * Math.cos(q) - s * Math.sin(q)) * v, vy: -(s * Math.cos(q) + c * Math.sin(q)) * v, vz: 30 + Math.random() * 130, c: Math.random() < 0.7 ? '#ff9a5c' : '#fff0dc', t: 0.2 + Math.random() * 0.2, s: 1 + Math.random() * 2.5, old }); }
}
export function smoke(x, y, z, c) { S.bits.push({ x, y, z, vx: (Math.random() - 0.5) * 20, vy: 0, vz: 45, up: 1, c, t: 0.45, s: 3 + Math.random() * 3 }); }
/* 피해 흔적: 연기, 떨어지는 장갑, 불꽃. n은 1초에 나오는 수 */
export const often = (n, dt, f) => { for (n *= dt; n > 0; n--) if (Math.random() < n) f(); };
export const fume = (o, z, s, t, c) => S.bits.push({ x: o.x + (Math.random() - 0.5) * 10, y: o.y - 1, z, vx: (Math.random() - 0.5) * 12, vy: 0, vz: 36, up: 1, puff: t, c: c[Math.random() * c.length | 0], t, s });
export const chip = (o, z, c, v, s, t) => { const a = Math.random() * TAU; S.bits.push({ x: o.x, y: o.y, z, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: 30 + Math.random() * 60, c: c[Math.random() * c.length | 0], t, s }); };
export const SOOT = ['#26252b', '#38373e', '#4b4a50'], ASH = ['#8b8a82', '#a3a298', '#75746d'], HERO_PLATE = ['#e6ebf7', '#a3b3e0', '#3a6fd8'];
export function wearStep(dt) {
  const n = Hero.wearOf(S.hp), k = 1 + Math.hypot(S.vx, S.vy) / 300;
  if (!n || S.dead || S.t - S.healA < Hero.HEAL) return;
  often([0, 10, 21, 29][n] * k, dt, () => fume(S, 44, [0, 5, 8, 12][n], [0, 0.5, 0.75, 0.95][n], n > 2 ? SOOT : ASH));
  often([0, 1.8, 3.7, 6][n], dt, () => chip(S, 34, HERO_PLATE, 34, 3 + Math.random() * 2, 0.8));
  often([0, 4.7, 12, 22][n], dt, () => chip(S, 38, ['#ffffff', '#b5fbff'], 60, 1 + Math.random() * 1.6, 0.4));
}
