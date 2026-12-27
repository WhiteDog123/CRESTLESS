import { TAU, cl, deg, fast, lim2, mix, rad, smooth, snap, tz, wrap } from './sprite.js';

const ZERO = { pel: [0, 0, 0], tor: [0, 0, 0], head: [0, 0, 0], gun: [0, 0, 0], jet: [-20, 8], roll: 0, yaw: 0, lift: 0, push: 0, flame: 0, gold: 0, wing: 0, bank: 0, lock: 0, calf: 0, aim: 0, crit: 0, shot: 0, blade: 0, flash: 0, guard: 0, twist: 0, win: 0, wear: 0, style: 0, sz: 0, steady: 0, hip: 37 };
export const pose = (o, ...more) => Object.assign({}, ZERO, o, ...more);
/* 자세 P 에서 팔다리만 고침 */
export const limbs = (P, R, L, more) => pose(P, { R: { ...P.R, ...R }, L: { ...P.L, ...L }, ...more });
export const lim = (ua, fa, th, sh, ft) => ({ ua, fa, th, sh, ft });
export const STAND = pose({ tor: [-1, 0, 0], head: [-2, 0, 0], gun: [-36, 0, 48], R: lim([-8, 24, 0], [22, 14, 0], [2, 8, 0], [-7, 5, 0], [0, 0, 8]), L: lim([-4, 14, 0], [12, 6, 0], [10, 9, 0], [-4, 6, 0], [0, 0, -12]) });
export const stride = ph => { const th = 5 + 36 * Math.sin(ph), sh = th - 12 - 54 * Math.max(0, Math.cos(ph)); return [[th, 4, 0], [sh, 3, 0], [Math.min(4, (sh + 12) * 0.7), 0, 0]]; };
export const walk = ph => { const sw = Math.sin(ph); return pose({ pel: [-9, 0, 5 * sw], tor: [-15, 0, -8 * sw], head: [-4, 0, 0], jet: [-34, 8], R: lim([38, 12, 0], [84, -6, 0], ...stride(ph)), L: lim([6 + 30 * sw, 12, 0], [42 + 24 * sw, 0, 0], ...stride(ph + Math.PI)) }); };
export const BOOST = pose({ pel: [-46, 0, 0], tor: [-54, 0, 0], head: [-14, 0, 0], jet: [-78, 5], flame: 1, calf: 1, lift: 9, R: lim([48, 14, 0], [86, 0, 0], [-34, 6, 0], [-78, 4, 0], [-66, 0, 0]), L: lim([-58, 24, 0], [-40, 14, 0], [22, 7, 0], [-62, 4, 0], [-40, 0, 0]) });
const BRAKE = pose({ pel: [10, 0, 0], tor: [12, 0, 0], head: [-6, 0, 0], jet: [-34, 24], R: lim([44, 14, 0], [86, 0, 0], [30, 10, 0], [-46, 8, 0], [-14, 0, 14]), L: lim([4, 52, 0], [34, 40, 0], [58, 12, 0], [34, 8, 0], [6, 0, -8]) });
export const legs = (P, R, L) => ({ R: { ...P.R, th: R[0], sh: R[1], ft: R[2] }, L: { ...P.L, th: L[0], sh: L[1], ft: L[2] } });
const CARVE = pose(BOOST, { pel: [-14, 0, 38], tor: [-24, 0, 50], head: [-6, 0, 0], jet: [-58, 8], lift: 7 }, { R: lim([30, 30, -10], [84, 0, 0], [-34, 16, 0], [-52, 10, 0], [-34, 0, 30]), L: lim([40, 44, 0], [66, 20, 0], [48, 10, 0], [2, 6, 0], [-6, 0, 10]) });
export const SKID = pose(BRAKE, { yaw: 82, roll: 24, pel: [-8, 0, 0], tor: [-14, 0, -46], gun: [0, 0, -78], wing: 1 }, { R: lim([40, 30, -40], [80, 10, -78], [6, 26, 0], [-20, 22, 0], [0, 0, 0]), L: lim([10, 60, 0], [30, 46, 0], [44, 8, 0], [-34, 6, 0], [0, 0, 0]) });
export const AIM = pose({ pel: [-4, 0, -14], tor: [-8, 0, -24], head: [-4, 0, 0], aim: 1, R: lim([54, 20, 0], [88, 4, 0], [-20, 12, 0], [-34, 8, 0], [-4, 0, 20]), L: lim([58, 4, 0], [86, -36, 0], [40, 12, 0], [-14, 8, 0], [0, 0, -6]) });
export const KICK = pose(AIM, { tor: [12, 0, -34], pel: [4, 0, -14], gun: [26, 0, 0], aim: 1, crit: 0, push: -5, R: { ...AIM.R, ua: [66, 24, 0], fa: [112, 8, 0] } });
export const REST = pose(STAND, { gun: [-24, 0, 52] });
export const cut = (yaw, pitch, o = {}) => pose({ pel: [-12, 0, yaw * 0.2], tor: [-20, 0, yaw * 0.42], head: [-6, 0, 0], gun: [pitch, 0, yaw], blade: 0.35, jet: [-34, 10], R: lim([62, 24, yaw * 0.5], [80, 8, yaw * 0.75], [-34, 10, 0], [-50, 8, 0], [-28, 0, 10]), L: lim([-24, 38, 0], [16, 32, 0], [56, 10, 0], [-4, 6, 0], [0, 0, -6]), ...o });
export const rise = { pel: [4, 0, 0], tor: [8, 0, 10], ...legs(cut(0, 0), [[-12, 12, 0], [-24, 8, 0], [0, 0, 12]], [[22, 12, 0], [-8, 8, 0], [0, 0, -8]]) };
export const burst = u => ({ wing: u > 0.16 ? fast((u - 0.16) * 6) : 0, flash: u > 0.12 && u < 0.42 ? 1 : 0 });
export const SPIN = u => { const f = smooth(u * 1.55), grow = smooth(u * 9) * (1 - 0.6 * smooth((u - 0.72) * 5)); return pose(cut(84, 3), { yaw: -720 * f, pel: [-4, 0, 14], tor: [-10, 0, 30], blade: 0.35 + 0.9 * grow, wing: smooth(u * 6), ...legs(cut(84, 3), [[-30, 24, 0], [-46, 20, 0], [-20, 0, 10]], [[46, 22, 0], [-22, 14, 0], [0, 0, -10]]) }); };
export const GUARD = pose({ pel: [-10, 0, 0], tor: [-16, 0, 14], head: [0, 0, 0], gun: [-40, 0, 60], jet: [-14, 4], guard: 1, R: lim([-30, 26, 0], [10, 20, 0], [-22, 14, 0], [-62, 8, 0], [-36, 0, 10]), L: lim([52, 4, 0], [104, -30, 0], [66, 12, 0], [-22, 8, 0], [0, 0, -6]) });
export const SHOVE = u => { const h = fast(u * 4), q = Math.exp(-u * 5) * Math.sin(u * 50) * 6; return pose(GUARD, { push: -15 * h, pel: [2 + q * 0.4, 0, 0], tor: [4 + q, 0, 22], head: [6, 0, 0], L: { ...GUARD.L, ua: [34, 10, 0], fa: [118 + q, -34, 0], th: [58, 12, 0], sh: [16, 8, 0] } }); };
export const RAM = pose(BOOST, { pel: [-54, 0, 0], tor: [-64, 0, 0], jet: [-84, 3], lift: 7, lock: 1, gold: 1, flame: 1.35 });
export const HURT = pose(BRAKE, { pel: [18, 0, 0], tor: [30, 0, -16], head: [24, 0, 0], jet: [4, 20], wing: 0.25 });
export const carve = c => pose(CARVE, { roll: -40 * c, wing: 0.35, bank: -0.45 * c });
export const trail = P => ({ ...P, gun: [-6, 0, 152], blade: 0.15, R: { ...P.R, ua: [-46, 26, 0], fa: [-30, 16, 0] } });
const lower = (P, Q, d) => ({ ...P, pel: [P.pel[0], 0, (Q.pel ? Q.pel[2] : 0) + d], ...legs(P, [Q.R.th, Q.R.sh, Q.R.ft].map(v => tz(v, d)), [Q.L.th, Q.L.sh, Q.L.ft].map(v => tz(v, d))) });
export const reach = (P, d, A) => {
  const t = lim2(d, 50), z = P.tor[2] + t;
  return { ...P, tor: tz(P.tor, t), twist: P.twist + t, head: tz(P.head, lim2(d, 80)), gun: tz(A.gun, d), aim: A.aim, crit: A.crit, shot: A.shot, R: { ...P.R, ua: [A.R.ua[0], 20, d - z * 0.4], fa: [A.R.fa[0], 4, d - z * 0.2] } };
};
export const slashAt = (i, tt, D) => i === 2 ? SPIN(cl(tt / D)) : i ? cut(-90 + 190 * fast(tt * 5.5), 2) : cut(100 - 190 * fast(tt * 5.5), 2);
const curve = (keys, s) => { let i = 1; while (i < keys.length - 1 && s > keys[i][0]) i++; const [a, u] = keys[i - 1], [b, v] = keys[i]; return u + (v - u) * smooth((s - a) / (b - a)); };
function ik(y, z, out = 0, foot = 0, turn = 0) {
  z /= Math.cos(rad(out));
  const d0 = Math.hypot(y, z), d = Math.min(37.6, Math.max(8, d0)); y *= d / d0; z *= d / d0;
  const th = Math.atan2(y, -z) + Math.acos(cl((324 + d * d - 400) / (36 * d)) );
  return [[deg(th), out, 0], [deg(Math.atan2(y - 18 * Math.sin(th), -(z + 18 * Math.cos(th)))), out, 0], [foot, 0, turn]];
}
function gait(p, o) {
  p = ((p % 1) + 1) % 1;
  if (p < o.duty) {
    const s = p / o.duty, e = cl((s - 0.55) / 0.45);
    return ik(o.front - (o.front + o.back) * s, 4 + 7 * e * e - o.h, 2, -48 * e * e);
  }
  const s = (p - o.duty) / (1 - o.duty);
  return ik(curve([[0, -o.back], [0.22, -o.back - 3], [0.62, o.front * 0.7 + 3], [0.86, o.front + 5], [1, o.front]], s), 4 + curve([[0, 7], [0.3, o.kick], [0.62, o.kick * 0.8], [1, 0]], s) - o.h, 2, curve([[0, -48], [0.28, -78], [0.7, -14], [0.9, 10], [1, 0]], s));
}
export const arm = (P, L, saber, lag = 0, up = 0) => ({ ...P, blade: 0.25, gun: saber ? [-4 + up, 0, 154 + lag] : [-10 + up, 0, 166 + lag], R: { ...P.R, ua: [-46 + lag * 0.4, 26, 0], fa: [-30 + lag * 0.4, 14, 0] }, L: { ...P.L, ua: L[0], fa: L[1] } });
export function runner(o) {
  const cycle = (o.front + o.back) * 0.93 / (o.duty * 250);
  return (t, saber) => {
    const p = t / cycle, a = p * TAU, c = Math.cos(a), air = Math.cos(2 * TAU * (p - (o.duty + 0.5) / 2)), h = o.hip + o.bob * air, q = { ...o, h };
    const P = pose({ steady: 1, hip: h, pel: [o.pel, 0, -o.twist * c], tor: [o.tor + 2 * air, 0, o.twist * 1.2 * c], head: [o.head, 0, 0], jet: [o.jet + 7 * Math.sin(2 * a - 1), 6], wing: o.wing ? o.wing * smooth(0.5 + 0.9 * air) : 0, roll: 2.5 * Math.sin(a) });
    const s = o.arms === 'pump' ? [[-8 + 46 * c, 16, 0], [46 + 44 * c, -6, 0]] : [[-62 + 6 * c, 24, 0], [-50 + 6 * c, 12, 0]];
    return arm({ ...P, ...legs({ R: {}, L: {} }, gait(p, q), gait(p + 0.5, q)) }, s, saber, 9 * Math.cos(a - 0.9));
  };
}
export const sprint = runner({ hip: 35, front: 11, back: 27, duty: 0.31, kick: 19, bob: 1.6, pel: -20, tor: -36, head: -18, jet: -58, twist: 11, arms: 'pump' });
export const ninja = runner({ hip: 29.5, front: 13, back: 25, duty: 0.38, kick: 12, bob: 0.5, pel: -36, tor: -58, head: -24, jet: -74, twist: 6, arms: 'back' });
export const CLASH = pose(GUARD, { win: 2, blade: 0.2, push: -4, pel: [4, 0, 0], tor: [2, 0, 20], head: [-6, 0, -10], L: { ...GUARD.L, ua: [40, 6, 8], fa: [110, -34, 10] } });
const SWAT = pose({ pel: [-14, 0, -24], tor: [-12, 0, -58], head: [-4, 0, 6], gun: [22, 0, 128], jet: [-20, 20], guard: 1, win: 2, sz: -24, blade: 0.45, push: 7,
  R: lim([-34, 46, 0], [18, 34, 0], [-38, 14, 0], [-54, 10, 0], [-30, 0, 14]), L: lim([84, 34, -26], [92, 30, -40], [58, 14, 0], [-10, 8, 0], [0, 0, -8]) });
export const TREAD = { hip: 33, front: 13, back: 15, duty: 0.45, kick: 6, h: 33 }, tread = (P, p, d) => ({ ...lower(P, legs({ R: {}, L: {}, }, gait(p, TREAD), gait(p + 0.5, TREAD)), d), steady: 1, hip: 33 });
const swat = u => u <= 0 ? CLASH : { ...mix(CLASH, SWAT, snap(u / 0.09)), win: u < 0.24 ? 2 : 0, wing: snap((u - 0.03) / 0.1) };
/* 조준 사격의 반동. 켜면 원래보다 크게 젖혀지고 오래(0.8초) 버티며, 총구 불꽃이 금색이 아님. 그리는 쪽이 정함 */
export const recoil = { on: false };
/* 일반 사격의 반동: 총신이 짧고 세게 튀었다가 0.13초면 제자리. 총구의 빛은 fx/rifle.js 가 그리므로 옛 불꽃은 끔. k 는 튀는 정도, 0이면 끔. 그리는 쪽이 정함 */
export const jolted = { k: 0 };
export function jolt(S, P) {
  const t = S.t - S.fireA; if (!jolted.k || S.weapon !== 1 || S.fireCrit || !(t >= 0 && t < 0.15) || S.hurt > 0.05) return P; const v = jolted.k * (t < 0.025 ? 0.6 + t * 16 : (1 - (t - 0.025) / 0.125) ** 1.6);
  return { ...P, shot: 0, gun: [P.gun[0] + 7 * v, P.gun[1], P.gun[2]], tor: [P.tor[0] + 7 * v, P.tor[1], P.tor[2] - 9 * v], push: P.push - 6 * v, R: { ...P.R, ua: [P.R.ua[0] - 34 * v, P.R.ua[1], P.R.ua[2]], fa: [P.R.fa[0] + 9 * v, P.R.fa[1], P.R.fa[2]] } };
}
const HEAVE = pose(KICK, { tor: [26, 0, -40], pel: [10, 0, -16], head: [8, 0, 6], gun: [46, 0, 4], push: -9, jet: [-62, 30] });
const heave = u => ({ ...HEAVE, wing: 0.4 + 0.75 * (1 - Math.exp(-u * 26) * Math.cos(u * 30)), flame: 1.1 * Math.exp(-Math.max(0, u - 0.16) * 11) });
const held = f => f < 0.05 ? f : f < 0.26 ? 0.0501 : 0.05 + 0.27 * cl((f - 0.26) / 0.44);
/* back: 늦은 패링이 되감는 자세. 있으면 그것만 그림 */
/* 맞은 쪽으로 크게 꺾이고 날개로 버팀. o: { a 때린 쪽, face 맞을 때 보던 쪽, t 지난 시간, block } */
export const flinch = { hit: null, back: null };
const bent = o => {
  const u = o.t, amp = Math.min(1, 0.55 + u / 0.05) * (u < 0.24 ? 1 : (1 - cl((u - 0.24) / 0.3)) ** 1.5) * (1 + 0.16 * Math.exp(-u * 14) * Math.cos(u * 60)), f = Math.cos(o.a - o.face), s = Math.sin(o.a - o.face);
  return { ...HURT, pel: [10 + 32 * f * amp, 0, s * 14 * amp], tor: [6 + 54 * f * amp, 0, s * 40 * amp], head: [-f * 26 * amp + 20 * f * cl(u / 0.12), 0, s * -20 * amp], jet: [-34 - 30 * amp, 24 + 14 * amp], wing: 0.3 + 0.8 * cl(u / 0.09) * amp };
};
/* hit 은 그림을 그릴 때만 줌. 총구의 자리(muzzle)는 자세가 바뀌어도 그대로 */
export function target(S, ram, hit = null) {
  const face = deg(S.face), way = deg(Math.atan2(S.dy, S.dx)), saber = S.weapon === 2, w = S.swing, v = Math.hypot(S.vx, S.vy);
  const hold = P => saber ? trail(P) : P;
  const step = P => {
    if (S.boost) { const d = wrap(way - face); return lower({ ...P, calf: 1, flame: 1, lift: 9, twist: P.tor[2] - d }, BOOST, d); }
    if (!S.moving || v < 40) return P;
    let d = wrap(deg(Math.atan2(S.vy, S.vx)) - face), p = S.run * TREAD.duty / 26;
    if (Math.abs(d) > 100) { d = wrap(d + 180); p = -p; }
    return tread(P, p, d);
  };
  if (w) {
    const past = g => w.t < g ? null : slashAt(w.i, w.t - g, w.d.t), P = past(0);
    return { k: 's' + w.i, P: S.boost && w.i < 2 ? step(P) : P, tr: 0.05, h: deg(w.a), past };
  }
  if (S.dash > 0) { const u = 1 - S.dash / S.dashLen; return { k: 'dash', P: hold(pose(BOOST, { wing: 0.7 * (1 - smooth((u - 0.45) * 2)), jet: [-60, 8], flame: 1.3 })), tr: 0.05, h: way }; }
  const pa = S.t - S.parryA;
  if (pa < 0.45 && saber) return { k: 'parry' + S.parryA, P: step(swat(pa)), tr: 0, h: face, back: pa > 0.01 && pa < 0.13 ? [0.012, 0.024, 0.036, 0.048].map(g => swat(Math.max(0, pa - g))) : null };
  const sa = S.t - S.shoveA;
  if (S.guard) return sa < 0.45 ? { k: 'shove' + S.shoveA, P: SHOVE(sa / 0.9), tr: 0.03, h: face } : { k: 'guard', P: step({ ...GUARD, win: S.parryT > 0 ? 1 : 0 }), tr: 0.08, h: face };
  if (S.hurt > 0.05 || hit && !hit.block && hit.t < 0.5 && !S.boost && S.t - S.fireA > 0.6) return { k: 'hurt', P: hit && !hit.block ? bent(hit) : HURT, tr: 0.04, h: face };
  const since = S.t - S.fireA, big = recoil.on && S.fireCrit && since >= 0 && since <= 0.8, fa = big ? held(since) : since, aiming = !saber && S.rmb, open = aiming ? 0.15 + 0.85 * (1 - S.bloom) : 0.3;
  let A = null, k = 'aim', tr = 0.12;
  if (!saber && fa < 0.32) { k = 'shot' + S.fireA; tr = 0; A = fa < 0.05 ? pose(AIM, { shot: S.fireCrit && !big ? 2 : 1, wing: 0.4 }) : { ...mix(big ? heave(since - 0.05) : KICK, AIM, smooth((fa - 0.05) / 0.27)), aim: mix(1, open, smooth(fa * 4)) }; }
  else if (aiming || !saber && fa < 0.6) A = pose(AIM, { aim: open, crit: S.ready ? 1 : 0, wing: 0.45 * open });
  if (S.boost) {
    const c = S.turnS, B = mix(ram ? RAM : BOOST, carve(Math.sign(c) || 1), smooth(Math.abs(c)));
    return { k: (ram ? 'ram' : 'boost') + (A ? k : ''), P: A ? reach(B, wrap(face - way), A) : hold(B), tr: ram ? 0.1 : A ? tr : 0.12, h: way };
  }
  if (A) return { k, P: step(A), tr, h: face };
  if (S.slide > 0) return { k: 'skid', P: saber ? trail(SKID) : SKID, tr: 0.1, h: way };
  if (S.moving && v >= 40) {
    return { k: saber ? 'ninja' : 'sprint', P: (saber ? ninja : sprint)(S.run / 250, saber), tr: 0.12, h: deg(S.way) };
  }
  return { k: 'stand', P: saber ? REST : STAND, tr: 0.14, h: face };
}
