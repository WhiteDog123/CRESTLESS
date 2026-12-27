import { b, cl, deg, fast, mix, rad, smooth, snap, spin } from './sprite.js';
import { PI, bone, cos, hash, oct, put, sin } from './shapes.js';

/* 뿔이 날개처럼 세 겹으로 펼쳐졌다가(a) 앞으로 겹쳐 창끝이 됨(b). s 좌우 */
const blades = ({ a, b: shut }, s) => [0, 1, 2].filter(k => !k || a >= 0.05).map(k => {
  const way = rad(mix(mix(-2, [26, 62, 104][k], a), [-3, 2, 7][k], shut)), l = mix(mix([22, 10, 6][k], [33, 37, 31][k], a), [36, 30, 24][k], shut), x = 13 - k * 0.5 + shut * k * 1.5, y = 30 - k * 9 * a, z = mix(13.5, 15 + k * 5, a);
  return bone('O', [s * x, y, z], [s * (x + sin(way) * l), y + cos(way) * l, z + mix(6.5, 7 + k * 5, a) * (1 - shut * 0.75)], mix(6.4, 10 - k, a * (1 - shut * 0.6)), 0.12, 4.5);
});
/* 겨누면 펼치고, 조준이 굳을 때 모으고, 돌진이 끝나면 접음. 겨누다 맞으면 곧 접힘 */
function unfold(v, e, dt, { windup, recover, wind, out, fly, lane }) {
  const w = v.wing || (v.wing = { a: 0, b: 0 });
  if (wind && !fly) { w.a = fast((windup - e.t) / lane.open); w.b = fast((lane.lock - e.t) / lane.shut); }
  else if (e.state === 'rush' && !out && !fly) w.a = w.b = 1;
  else if (e.state === 'rest' && !out && !fly) w.a = w.b = fast(e.t / (recover || 1) / 0.55);
  else w.a = Math.max(0, w.a - dt / 0.12);
  return w.a > 0 ? w : null;
}
/* 외바퀴 돌격기: roll 바퀴 회전, lean 앞뒤, tip 넘어짐, on 눈, wing 펼친 뿔 */
export function roller(o) {
  const R = 23, fin = v => { const q = spin(v, o.lean, o.tip, 0); return [q[0], q[1], q[2] + 15 * Math.abs(sin(rad(o.tip))) + (o.hop || 0)]; };
  const wheel = { o: [0, 0, R], r: [o.roll, 0, 0] }, body = { o: [0, 0, R], r: [0, 0, 0] };
  const studs = Array.from({ length: 8 }, (_, k) => { const a = k * PI / 4 + PI / 8; return b('S', 0, cos(a) * (R - 0.4), sin(a) * (R - 0.4), 10, 5, 3.4, { rx: deg(a) - 90 }); });
  return [
    ...put([...oct('N', 0, 0, 0, R, 12, 1), ...oct('O', 0, 0, 0, 11, 14, 1), ...[0, 60, 120].map(a => b('N', 0, 0, 0, 14.6, 20, 3, { rx: a })), ...studs], wheel, fin),
    ...put([
      ...[1, -1].flatMap(s => [b('N', s * 11, 0, 0, 5, 9, 9), bone('O', [s * 12, -1, 1], [s * 12, 7, 25], 6.5, 1.3, 9), bone('N', [s * 11.5, -3, 2], [s * 10, -21, 16], 4, 1),
        bone('N', [s * 9, 20, 17], [s * 13, 31, 13], 7.5, 0.8), ...(o.wing && !(o.hurt && o.hurt !== 3 && s > 0) ? blades(o.wing, s) : [bone('O', [s * 13, 30, 13.5], o.hurt && o.hurt !== 3 && s > 0 ? [14, 38, 16] : [s * 12, 52, 20], 6.2, o.hurt && o.hurt !== 3 && s > 0 ? 0.7 : 0.15)]), bone('N', [s * 6, -18, 21], [s * 8, -31, 29], 5, 1.25)]),
      ...([2, 4].includes(o.hurt) ? [b('N', 0, -5, 25, 20, 22, 4), b('J', 0, -6, 31, 11, 12, 9), b('H', 0, -6, 31.6, 6, 7, 10), b('N', 10, -5, 30, 3, 24, 9, { ry: -10 }), b('N', 0, -17, 31, 20, 3, 8), b(o.hurt === 4 ? 'K' : 'O', -11, -2, 29, 4, 15, 9, { ry: 18 }), ...(o.hurt === 4 ? [b('K', -7, 21, 27, 9, 4, 9, { rx: 40 }), b('J', 6, 18, 23, 12, 7, 1.8, { rx: 40, ry: 24 })] : [])] : [b('O', 0, -5, 29, 27, 27, 9, { tw: 0.72, td: 0.74 })]), ...(o.hurt === 3 ? [b('J', 0, -5, 30, 26, 26, 1.8, { ry: 22 }), b('J', 0, -5, 31, 26, 25, 1.6, { rx: 18, ry: -14 }), b('J', 0, 18, 22, 27, 9, 1.8, { rx: 40, ry: 24 })] : []), ...(o.hurt === 1 ? [b('N', 6, -8, 31.4, 13, 14, 7, { rx: -8, ry: 14 }), b('J', 6.5, -8, 34.6, 5, 5, 2.6, { rz: 25 }), b('K', -8, 3, 31, 9, 13, 7, { ry: -12 }), b('K', -8, 21, 27, 8, 4, 9, { rx: 40 })] : []), b('N', 0, -17, 21, 21, 10, 12, { tw: 0.8 }), b('O', 0, 18, 21, 27, 8, 27, { tw: 0.74, rx: 40 }),
      b('N', 0, 21, 23.5, 18, 3, 18, { tw: 0.8, rx: 40 }), b(o.on ? 'J' : 'N', 0, 22, 24.7, 13, 1.8, 12.5, { tw: 0.85, rx: 40 }), ...(o.on ? [b(o.on > 1 ? 'H' : 'N', 0, 22.8, 25.6, o.on > 1 ? 8 : 4.6, 1.6, o.on > 1 ? 8 : 5.6, { rx: 40 })] : [])
    ], body, fin)
  ];
}
/* lane이 있으면 뿔이 펼쳐지고, 겨누는 동안 떨지 않으며, 조준이 굳으면(lock초 전) 바퀴까지 멈춤 */
export function rollerPose({ e, t, v, windup, recover, p, dt, c, s, out, fly, wind, bad, calm, tick, jolt, dark, lane, land }) {
  const o = { roll: 0, lean: 0, tip: 0, hop: 0, on: 1 }, go = v.vx * c + v.vy * s, hold = lane && wind; if (hold) { t = 0; jolt = false; }
  const yaw = deg(e.face) - 90; if (!(hold && e.t <= lane.lock)) v.roll -= (wind ? 700 + 1100 * p : out ? 400 * Math.exp(-v.stun * 2) : deg(go / 21)) * dt; o.roll = v.roll % 360;
  if (out) { o.tip = 82 * smooth(v.stun / 0.24) * smooth(e.stun / 0.3) + 5 * sin(v.stun * 30) * Math.exp(-v.stun * 4); o.hop = v.stun < 0.24 ? 16 * sin(v.stun / 0.24 * PI) : 0; o.on = e.stun < 0.3 ? 1 : 0; }
  else if (fly) { o.lean = 14 * sin(t * 24); o.on = 0; }
  else if (wind) { o.lean = 17 * snap(p / 0.3) + sin(t * 95) * 1.4; o.on = 2; }
  else if (e.state === 'rush') { o.lean = -13; o.on = 2; }
  else if (e.state === 'rest') o.lean = 9 * cl(e.t / (recover || 1));
  else o.lean = -5 * cl(go / 120);
  if (bad) { o.hurt = 4; if (dark) o.on = 0; if (calm) { const k = wind ? sin(t * 40) * 3 : e.state === 'rush' ? 0 : 11 * sin(v.roll * PI / 180 * 0.8); o.tip = k + (jolt && e.state !== 'rush' ? (hash(tick, 4) - 0.5) * 22 : 0); o.hop = Math.abs(sin(v.roll * PI / 180)) * 2.4 - Math.abs(sin(o.tip * PI / 180)) * 10; } }
  if (lane) o.wing = unfold(v, e, dt, { windup, recover, wind, out, fly, lane });
  return land && !out && !fly && e.state === 'move' ? { parts: land.settle(o, { e }, land), plain: () => roller(o), yaw } : { parts: roller(o), yaw }; /* land: 내려앉는 중(settle.js) */
}
