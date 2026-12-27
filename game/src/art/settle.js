/* 적이 내려앉는 자세(비주얼 단계 arrive). 판을 오므린 채 떨어져, 다리와 바퀴가 먼저 받고, 몸통이 한 박자 늦게 내려앉고, 일어서면서 판을 하나씩 열었다 닫음
   turretPose, rollerPose 가 정한 자세 o 에 얹음. 끝나면 얹은 것이 모두 0이라 평소 자세와 이어짐
   land: { t 닿은 뒤의 초(떨어지는 중은 음수), at 닿은 자리 [x, y], q 수치(data/look.js 의 arrive) } */
import { cl, deg, mix, rad, smooth } from './sprite.js';
import { PI, bone, cos, put, sin } from './shapes.js';
import { roller } from './roller.js';
import { turret } from './turret.js';

export const OVER = 0.62, SEEN = 0.5; /* 평소 자세로 돌아오는 때, 눈이 켜지는 때. 가장 빠른 공격 예고는 0.8초(foes/common.js 의 cd) */
/* 때마다 적어 둔 값 사이를 부드럽게 이음 */
const key = (t, ...q) => { if (t <= q[0][0]) return q[0][1]; for (let i = 1; i < q.length; i++) if (t < q[i][0]) return mix(q[i - 1][1], q[i][1], smooth((t - q[i - 1][0]) / (q[i][0] - q[i - 1][0]))); return q[q.length - 1][1]; };
/* 등딱지 밑에 경첩으로 달린 판. up 0은 수평, -90은 늘어짐. 길이가 줄면 등딱지 밑으로 밀려 들어간 것 */
const flap = (m, [x, y, z], a, up, l, w) => { if (l < 1.5) return []; const e = rad(up), c = cos(a) * cos(e) * l, s = sin(a) * cos(e) * l; return [{ ...bone(m, [x, y, z], [x + c, y + s, z + sin(e) * l], w, 0.8, 3.4), loose: true }]; /* 몸통이 아님(art/wounds.js) */ };
/* n번째 판의 [각도, 남은 길이] */
const vent = (t, n, q) => { const u = t - q.vent - n * q.gap; return [key(u, [0, -86], [0.09, 2], [0.14, 4], [0.24, -86]), key(u, [0.23, 1], [0.3, 0])]; };

/* 세 다리. 몸은 닿자마자 움직이기 시작하므로, 발은 닿은 자리를 딛고 있다가 하나씩 들어 따라감. 부서지기 직전의 모습(o.hurt)은 turret.js 와 같음 */
function legs(o, { e }, { t, at }, h, knee, spread) {
  const far = Math.hypot(at[0] - e.x, at[1] - e.y) / 0.93, m = Math.min(1, 24 / (far || 1)) / 0.93, hx = (at[0] - e.x) * m, hy = (at[1] - e.y) * m, out = [], bad = o.hurt === 4;
  for (let k = 0; k < 3; k++) {
    const a = rad(90 + k * 120), c = cos(a), s = sin(a), u = smooth((t - 0.2 - k * 0.08) / 0.14), lame = bad && k === 1; let gx = 0, gy = 0, gz = 0;
    if (o.walk != null) { const p = ((o.walk + k / 3) % 1 + 1) % 1, w = p < 0.7 ? 0.5 - p / 0.7 : smooth((p - 0.7) / 0.3) - 0.5; gx = o.wx * w; gy = o.wy * w; gz = p < 0.7 ? 0 : 13 * sin((p - 0.7) / 0.3 * PI); }
    let fx = c * spread + mix(hx, gx, u), fy = s * spread + mix(hy, gy, u), fz = gz * u; if (lame) { fz *= 0.15; fx *= 1.12; fy *= 1.12; }
    fz += sin(u * PI) * Math.min(9, far) * (1 - u) - key(t, [0, 0], [0.03, 3], [0.2, 3], [0.34, 0]);
    const A = [c * 9, s * 9, h - 2], B = [c * 25 + fx * 0.15, s * 25 + fy * 0.15, knee - (lame ? 11 : 0) + fz * 0.6], C = [fx, fy, fz];
    out.push(...put([bone('N', A, B, 5, 0.8), bone(bad ? 'N' : 'V', B, mix(B, C, 0.55), bad ? 3.6 : 8, 0.6), bone('N', mix(B, C, 0.5), C, 4.6, 0.35), { ...bone('N', [0, 0, 0], [0, 0, 1], 7), x: B[0], y: B[1], z: B[2], h: 7, rx: 0, rz: deg(a) }]));
  }
  return out;
}
export function turretSettle(o, seen, land) {
  const { t, q } = land, low = key(t, [-0.1, 12], [0, 8], [0.075, -q.squat], [0.13, -q.squat], [0.3, 4], [0.45, 0]), side = (o.sag || 0) - (o.hurt ? 3 : 0), h = 45 + low + side;
  const spread = 31 + key(t, [-0.16, -15], [-0.02, -8], [0.035, q.spread], [0.15, q.spread * 0.83], [0.32, -2], [0.45, 0]), knee = 60 + side + key(t, [-0.1, 10], [0, 6], [0.05, -13], [0.09, -20], [0.13, -20], [0.29, 4], [0.45, 0]);
  const body = turret({ ...o, sink: -low / 13, tilt: o.tilt + key(t, [0.04, 0], [0.12, -17], [0.18, -15], [0.34, 5], [0.46, 0]), off: o.off || t < SEEN, walk: null }).slice(12), f = body[0].f;
  /* 판은 다리 사이 세 곳 가운데 포신 쪽을 뺀 두 곳에 */
  const a = rad(o.aim), x = sin(a) * 7, y = -cos(a) * 7, way = r => cos(r - land.face), all = [30, 150, 270].map(rad), skip = all.reduce((b, r) => way(r) > way(b) ? r : b);
  const flaps = all.filter(r => r !== skip).flatMap((r, n) => { const [up, l] = vent(t, n, q); return flap('V', [x + cos(r) * 12, y + sin(r) * 12, 16], r, up, 25 * l, 17); });
  return [...legs(o, seen, land, h, knee, spread), ...body, ...put(flaps, { o: f.o, r: [0, 0, 0] })];
}
/* 바퀴는 땅에 박히고, 몸통은 바퀴의 축을 중심으로 앞으로 숙였다가 돌아옴 */
export function rollerSettle(o, seen, { t, q }) {
  const all = roller({ ...o, lean: o.lean * smooth((t - 0.2) / 0.25), hop: (o.hop || 0) + key(t, [0, 0], [0.035, -q.dig], [0.18, -q.dig * 0.86], [0.31, 2], [0.4, 0]), on: t < SEEN ? 0 : o.on }), was = all[all.length - 1].f;
  const f = { o: was.o, r: [key(t, [-0.1, 12], [0.02, 10], [0.1, -q.bow], [0.16, -q.bow * 0.94], [0.32, 8], [0.45, 0]), 0, 0] };
  const flaps = [1, -1].flatMap((s, n) => { const [up, l] = vent(t, n * 1.6, q); return flap('O', [s * 12, -4, 29], s > 0 ? 0.12 : PI - 0.12, up, 25 * l, 24); });
  return [...all.map(p => p.f === was ? { ...p, f } : p), ...put(flaps, f, all[0].fin)];
}
