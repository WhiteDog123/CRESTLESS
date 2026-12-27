import { b, cl, deg, mix, rad, smooth, snap } from './sprite.js';
import { PI, bone, cos, hash, oct, put, sin } from './shapes.js';

/* 세 발 포탑: open 포신 갈라짐, sink 다리 박기, kick 반동, glow 눈 상태 */
export function turret(o) {
  const h = 45 - 13 * o.sink - (o.hurt ? 3 : 0) + (o.sag || 0), out = [];
  for (let k = 0; k < 3; k++) {
    const a = rad(90 + k * 120), c = cos(a), s = sin(a), R = 31 + 11 * o.sink;
    let fx = c * R, fy = s * R, fz = 0;
    if (o.walk != null) { const p = (((o.walk + k / 3) % 1) + 1) % 1, q = p < 0.7 ? 0.5 - p / 0.7 : smooth((p - 0.7) / 0.3) - 0.5; fx += o.wx * q; fy += o.wy * q; fz = p < 0.7 ? 0 : 13 * sin((p - 0.7) / 0.3 * PI); }
    const lame = o.hurt && o.hurt !== 3 && k === 1; if (lame) { fz *= 0.15; fx *= 1.12; fy *= 1.12; }
    const hip = [c * 9, s * 9, h - 2], knee = [c * 25 + fx * 0.15, s * 25 + fy * 0.15, h + (lame ? 4 : 15) - 5 * o.sink + fz * 0.6], foot = [fx, fy, fz];
    out.push(...put([bone('N', hip, knee, 5, 0.8), bone([2, 4].includes(o.hurt) ? 'N' : lame && o.hurt === 1 ? 'K' : 'V', knee, mix(knee, foot, 0.55), [2, 4].includes(o.hurt) ? 3.6 : lame ? 5 : 8, 0.6), bone('N', mix(knee, foot, 0.5), foot, 4.6, 0.35), b('N', ...knee, 7, 7, 7, { rz: deg(a) })]));
  }
  const f = { o: [0, 0, h], r: [(o.tilt || 0) - (o.hurt ? 5 : 0), o.bank || 0, o.aim + (o.jerk || 0)] }, x = 2.6 + 6 * o.open, y = -11 * o.kick, eye = o.glow > 0.5 && !o.off ? 'H' : 'N', lens = o.off ? 'N' : 'X';
  out.push(...put([
    ...oct('N', 0, 0, -3, 10, 7), ...([2, 4].includes(o.hurt) ? [b('N', 0, -7, 5, 21, 18, 8, { tw: 0.8, td: 0.8 }), b('X', 0, -7, 13, 11, 11, 10), b('H', 0, -7, 13.5, 6, 6, 11), b('N', 9, -7, 13, 3, 18, 12, { ry: -8 }), b('N', -9, -15, 13, 3, 3, 13), b(o.hurt === 4 ? 'K' : 'V', -11, 0, 9, 4, 9, 13, { ry: 16 }), ...(o.hurt === 4 ? [b('K', 0, 4, 6, 17, 3, 9, { rx: 14 }), b('X', 0, 25, 6, 9.6, 2, 9.6, { rz: 18 })] : [])] : [b('V', 0, -7, 9, 25, 22, 18, { tw: 0.76, td: 0.7 })]), ...(o.hurt === 1 ? [b('N', 7, -8, 15, 13, 13, 9, { rx: 8, ry: 20 }), b('J', 8, -7, 18.6, 5, 5, 3, { rz: 30 }), b('K', -8, -4, 13, 9, 14, 8, { ry: -14 })] : []), b('N', 0, -18, 8, 15, 8, 10, { tw: 0.8, td: 0.8 }),
    b('N', 0, 3, 19, 19, 7, 18, { rx: 42 }), ...([2, 4].includes(o.hurt) ? [] : [b(o.hurt === 1 ? 'K' : 'V', 0, -3, 27, 20, 7, 4, { rx: 42, ry: o.hurt === 1 ? 9 : 0 })]), ...(o.hurt === 3 ? [b('X', 0, -7, 11, 25, 22, 1.8, { ry: 24, tw: 1, td: 0.86 }), b('X', 0, -7, 7, 26, 23, 1.6, { rx: 20, ry: -12 }), b('X', 0, 22, 6, 10, 2, 9.6, { rz: 18 })] : []), b(lens, 0, 5.4, 21.4, 13, 1.6, 12, { rx: 42 }), b(eye, 0, 6.2, 22.2, o.glow > 0.5 ? 8 : 4.6, 1.6, o.glow > 0.5 ? 8 : 5.4, { rx: 42 }),
    ...[1, -1].flatMap(s => [b('V', s * x, 24 + y, 5, 4.6, 42, 8, { tw: 0.75 }), b('N', s * x, 6 + y, 4, 6, 10, 10), b('N', s * x, 46 + y, 5, 5.6, 5, 9.5)]),
    ...(o.open > 0.3 ? [b('X', 0, 24 + y, 5, 2.6 + o.glow * 2, 40, 2.6 + o.glow * 2)] : [])
  ], f));
  return out;
}
export function turretPose({ e, t, v, p, dt, sp, out, fly, wind, bad, calm, tick, jolt, dark, land }) {
  const a = t - e.shotAt, back = a < 0.6;
  v.walk += sp * dt / 44;
  const o = { aim: deg(e.face) - 90, sink: 0, open: 0, kick: 0, tilt: 0, glow: 0, off: out || fly, walk: sp > 12 && !fly && !out && !wind ? v.walk : null, wx: v.vx / (sp || 1) * 31, wy: v.vy / (sp || 1) * 31 };
  if (out) { o.sink = 1.15; o.tilt = -20 + 5 * sin(t * 22) * Math.exp(-v.stun * 3); }
  else if (fly) o.tilt = 16;
  else if (wind) { o.sink = snap(p / 0.35); o.open = snap((p - 0.15) / 0.35) * (1 + 0.1 * sin(t * 90) * p); o.glow = cl((p - 0.15) / 0.5); }
  else if (back) { o.sink = 1 - smooth((a - 0.36) / 0.2); o.open = 1 - smooth((a - 0.12) / 0.35); o.kick = 1 - smooth((a - 0.08) / 0.45); o.tilt = 9 * o.kick; }
  if (bad) { o.hurt = 4; o.off = o.off || dark; if (calm) { const k = o.walk == null ? 0 : sin(o.walk * 2 * PI); o.bank = 5 + 6 * k + (jolt ? (hash(tick, 5) - 0.5) * 14 : 0); o.sag = o.walk == null ? sin(t * 9) * 0.6 : -4 * Math.max(0, k); if (jolt && !wind) o.jerk = (hash(tick, 4) - 0.5) * 30; } }
  return land && !out && !fly && !wind && !back ? { parts: land.settle(o, { e }, land), plain: () => turret(o), yaw: 0 } : { parts: turret(o), yaw: 0 }; /* land: 내려앉는 중(settle.js) */
}
