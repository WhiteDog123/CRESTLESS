/* 손이 닿을 곳 T를 정하면 어깨와 팔꿈치의 각도를 구함. k는 R이나 L, bend는 팔꿈치가 향할 쪽 */
import { add3, at, deg } from '../art/sprite.js';
const { hypot, max, min, sqrt, asin, atan2 } = Math, sub = (a, c) => a.map((t, i) => t - c[i]), mul = (a, q) => a.map(t => t * q), dot = (a, c) => a.reduce((s, t, i) => s + t * c[i], 0);
export function hold(P, k, T, bend) {
  const s = k === 'R' ? -1 : 1, tor = { o: at({ o: [0, 0, 0], r: P.pel }, [0, 0, 4]), r: P.tor }, O = at(tor, [s * 10.5, 0, 14.5]), A = 11, B = 13; /* 위팔과 아래팔의 길이 */
  const d = sub(T, O), L = min(hypot(...d), A + B - 0.2), u = mul(d, 1 / hypot(...d)), a = (A * A - B * B + L * L) / (2 * L);
  let n = sub(bend, mul(u, dot(bend, u))); n = mul(n, 1 / (hypot(...n) || 1)); const E = add3(O, add3(mul(u, a), mul(n, sqrt(max(0, A * A - a * a))))), Q = add3(O, mul(u, L));
  const ang = (v, z) => { const q = mul(v, 1 / hypot(...v)); return [deg(asin(max(-1, min(1, q[1])))), -s * deg(atan2(-q[0], -q[2])), -P.tor[2] * z]; };
  return { ...P, [k]: { ...P[k], ua: ang(sub(E, O), 0.4), fa: ang(sub(Q, E), 0.2) } };
}
