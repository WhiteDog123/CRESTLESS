import { CX, GY, KY, KZ, N, RGB, add3, at, deg, mix, rad, rot, smooth, snap, verts, wrap } from './sprite.js';
import { LitBuffer } from './raster.js';
import { build, feetOf, handOf } from './hero-model.js';
import { settle, unfold } from './feather.js';
import { dashing } from './dash.js';
import { alive, glide, watch } from './life.js';
import { plan, strike } from './strike.js';
import { charge, gild, lunge, ram as rush, shooting } from './ram.js';
import { HURT, REST, flinch, jolt, limbs, pose, target } from './hero-poses.js';

export const sheet = () => Object.assign(document.createElement('canvas'), { width: N, height: N });
export const HEAL = 0.8, wearOf = hp => hp <= 10 ? 3 : hp <= 30 ? 2 : hp <= 60 ? 1 : 0;
export const old = sheet(), tint = sheet(), buf = LitBuffer(N, N), art = sheet(), ground = sheet(), ac = art.getContext('2d'), gc = ground.getContext('2d'), pool = Array.from({ length: 16 }, sheet), A = { k: '', t0: 0, from: null, cur: null, slip: [0, 0], was: [0, 0] }; /* slip: 두 발이 제자리에 있도록 몸을 옮긴 거리, was: 자세가 바뀌기 직전의 slip */
let slot = 0;
/* 켜면 칼날이 분홍 대신 흰색과 파랑이고, 휘두를 때의 옛 잔상(ghosts)을 그리지 않음. 그리는 쪽이 정함 */
export const steel = { on: false }, forge = parts => steel.on ? parts.map(p => p.m === 'P' ? { ...p, m: 'L' } : p) : parts;
/* 쓰러짐: 앞으로 무너져 두 무릎과 왼손으로 땅을 짚음. */
export const FALL = (() => {
  const vsub = (a, c) => a.map((t, i) => t - c[i]), vlen = a => Math.hypot(...a), vmul = (a, k) => a.map(t => t * k), vdot = (a, c) => a.reduce((s, t, i) => s + t * c[i], 0);
  function hold(P, k, T, bend) {
    const s = k === 'R' ? -1 : 1, tor = { o: at({ o: [0, 0, 0], r: P.pel }, [0, 0, 4]), r: P.tor }, S = at(tor, [s * 10.5, 0, 14.5]), A = 11, B = 13;
    let d = vsub(T, S), L = Math.min(vlen(d), A + B - 0.2); const u = vmul(d, 1 / vlen(d)), a = (A * A - B * B + L * L) / (2 * L), h = Math.sqrt(Math.max(0, A * A - a * a));
    let n = vsub(bend, vmul(u, vdot(bend, u))); n = vmul(n, 1 / (vlen(n) || 1)); const E = add3(S, add3(vmul(u, a), vmul(n, h))), H = add3(S, vmul(u, L));
    const ang = (v, m, z) => { const q = vmul(v, 1 / vlen(v)); return [deg(Math.asin(Math.max(-1, Math.min(1, q[1])))), -s * deg(Math.atan2(-q[0], -q[2])), -P.tor[2] * z]; };
    return { ...P, [k]: { ...P[k], ua: ang(vsub(E, S), 0, 0.4), fa: ang(vsub(H, E), 0, 0.2) } };
  }
  const KNEEL = pose(REST, { blade: 1, wing: 0, flame: 0 });
  const set = (o, R, L, rh, rb, lh, lb) => hold(hold(limbs(KNEEL, { th: R[0], sh: R[1], ft: R[2] }, { th: L[0], sh: L[1], ft: L[2] }, o), 'R', rh, rb), 'L', lh, lb);
  const DOWN = [-86, 4, 0], TOE = [-160, 0, 0];
  const BOTH = k => [[[k, 12, 0], DOWN, TOE], [[k, 12, 0], DOWN, TOE]];
  const B1 = set({ pel: [-4, 0, 0], tor: [-14, 0, 8], head: [4, 0, 0], gun: [-60, 0, 40], jet: [-24, 8] }, ...BOTH(0), [-14, 6, -2], [-1, -0.6, 0], [13, 6, 0], [1, -0.6, 0]);
  const B2 = set({ pel: [-30, 0, 0], tor: [-62, 0, 0], head: [-2, 0, 0], gun: [-20, 0, 60], jet: [-40, 26], wing: 0.3, blade: -1.3 }, ...BOTH(48), [-19, 10, -10], [-1, -0.4, 0.4], [9, 26, -13], [1, 0, 0.5]);
  return [[0, HURT, 0.07], [0.13, B1, 0.16], [0.42, B2, 0.2], [0.93, { ...B2, head: [-64, 0, 14], wing: 0.12 }, 0.16]];
})();
export const FLAT = [-7, 0, 60];
export const eyeOn = q => q < 0.78 || q > 0.84 && q < 0.93, eye = { on: false, at: [] };
export function fall(S) {
  const q = S.deadT, h = deg(S.face), saber = S.weapon === 2;
  if (A.k !== 'fall') { A.k = 'fall'; A.from = A.cur || { ...HURT, yaw: h }; }
  let P = { ...A.from, yaw: h + wrap(A.from.yaw - h), flash: 0, shot: 0, crit: 0, guard: 0, win: 0 };
  for (const [k, Q, d] of FALL) { if (q < k) break; const u = (q - k) / d; P = mix(P, { ...Q, yaw: h, gun: saber || k < 0.3 ? Q.gun : FLAT }, k > 0.3 ? smooth(u) : snap(u)); }
  A.cur = P; A.slip = [0, 0]; watch(S, false); glide(S, P.yaw); const lit = eyeOn(q), Q = { ...P, wear: wearOf(S.hp), style: 3, fan: unfold(S, P, 'fall') }, raw = build(Q, S.t, saber, null).parts;
  buf.clear(); buf.add(forge(raw.filter(p => p.m !== 'P' || P.blade > -1.2)).map(p => !lit && 'CE'.includes(p.m) ? { ...p, m: 'D' } : p), CX, GY / KY, rad(P.yaw - 90));
  const [body, shadow] = buf.finish(q < 0.09); ac.putImageData(body, 0, 0); gc.putImageData(shadow, 0, 0);
  eye.on = q > 0.13 && lit; if (eye.on) eye.at = eyesSeen(raw, body.data, P);
}
/* 눈빛을 그릴 자리. 머리나 팔에 가려진 눈은 빼고, 둘 다 가려졌으면 두 눈 가운데 한 곳 */
function eyesSeen(raw, px, P) {
  const all = raw.filter(p => p.eye).map(p => { const v = verts(p, 0, 0, rad(P.yaw - 90)).reduce((a, c) => a.map((t, i) => t + c[i] / 8), [0, 0, 0]); return [v[0], v[1] * KY - v[2] * KZ]; });
  const seen = all.filter(([x, y]) => { for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const k = ((Math.round(y + GY) + j) * N + Math.round(x + CX) + i) * 4; if (RGB.C.some(c => c.every((t, n) => t === px[k + n]))) return true; } return false; });
  return seen.length ? seen : [all[0].map((t, i) => (t + all[1][i]) / 2)];
}
/* 정한 자세 P 를 그대로 그림 */
export function still(S, P) {
  const Q = { ...P, yaw: P.yaw + deg(S.face), style: 3, wear: wearOf(S.hp) }; buf.clear(); buf.add(forge(build(Q, S.t, S.weapon === 2, []).parts), CX, GY / KY, rad(Q.yaw - 90));
  const [body, shadow] = buf.finish(false); ac.putImageData(body, 0, 0); gc.putImageData(shadow, 0, 0); return Q;
}
export function render(S, ram, saberSpeed) {
  if (S.dead) return fall(S);
  if (flinch.back) { watch(S, false); A.slip = [0, 0]; A.k = 'back'; A.from = null; A.cur = still(S, flinch.back); settle(S, A.cur); return; } /* 다음 자세는 여기서 이어짐 */
  const hit = flinch.hit, q0 = target(S, ram, hit), q1 = strike.on ? plan(S, q0) : q0, q = rush.on ? charge(S, q0, q1) : q1, saber = S.weapon === 2;
  watch(S, q.k === 'stand' && S.t - S.healA > 1.3 && !(S.hurt > 0)); const L = q.k === 'stand' ? alive(q.P, saber) : null, T = { ...(L || q.P), yaw: q.P.yaw + q.h };
  if (q.k !== A.k) { A.k = q.k; A.t0 = S.t; A.from = A.cur; A.was = A.slip; }
  const age = S.t - A.t0, left = A.from && age < q.tr ? 1 - snap(age / q.tr) : 0, own = L && feetOf(L).map((v, i) => v - feetOf(q.P)[i]), slip = A.slip = [0, 1].map(i => A.was[i] * left + (own ? own[i] : 0)), P = A.from && age < q.tr ? mix({ ...A.from, yaw: T.yaw + wrap(A.from.yaw - T.yaw) }, T, snap(age / q.tr)) : T;
  A.cur = P; P.style = 3; glide(S, P.yaw);
  const ghosts = [], fan = unfold(S, L ? { ...P, wing: q.P.wing } : P, q.k, L && { wing: L.wing, turn: L.tor[2] - q.P.tor[2] }), ya = rad(P.yaw - 90), R = dashing(S, P, q.k), foot = R ? R.v : 1, turn = R ? rad(R.P.yaw - 90) : ya, [sx, sy] = rot(slip[0] * 0.93 * foot, slip[1] * 0.93 * foot, turn); /* R: 대시하는 자세(art/dash.js). A.cur 는 원래 자세라 다른 동작은 거기서 이어짐 */
  if (q.past && !steel.on) for (let g = 1; g <= 24; g++) {
    const Q = q.past(g * 0.004 * saberSpeed);
    if (!Q) break;
    const y = Q.yaw + q.h - P.yaw, h = handOf(Q), o = rot(h[0], h[1], rad(y));
    if (Math.hypot(...Q.gun.map((v, j) => v - P.gun[j]), y) > 1.5) ghosts.push({ o: [o[0], o[1], h[2]], r: [Q.gun[0], Q.gun[1], Q.gun[2] + y] });
  }
  const near = (q.back || []).flatMap(Q => build({ ...Q, yaw: P.yaw }, S.t, saber, null).shield).map(p => ({ ...p, m: 'T' }));
  const M = rush.on ? lunge(S, P, q.k) : null; /* 래밍: 어깨를 앞세운 자세(art/ram.js). 이것도 A.cur 는 원래 자세 */
  const paint = (wear, to) => {
    const Q = M ? { ...jolt(S, M), wear, fan: null } : R ? { ...R.P, style: 3, wear } : { ...jolt(S, P), wear, fan, arm: q.arm, tail: q.tail }, B = Q.tor;
    if (wear > 2 && q.k === 'stand') Q.tor = [B[0] - 12 * foot + 1.6 * foot * Math.sin(S.t * 5.2), B[1], B[2]];
    buf.clear(); buf.add(M ? forge(build(Q, S.t, saber, null).parts) : gild(forge(near.concat(build(Q, S.t, saber, ghosts).parts))), CX - sx, GY / KY - sy, turn);
    const [body, shadow] = buf.finish(S.hurt > 0.12 && !(hit && (hit.block || hit.t > 0.05)));
    to.putImageData(body, 0, 0); gc.putImageData(shadow, 0, 0);
  };
  const heal = S.t - S.healA;
  if (heal < HEAL) paint(S.healFrom, old.getContext('2d'));
  paint(wearOf(S.hp), ac);
  if (heal < HEAL + 0.45) { const c = tint.getContext('2d'); c.globalCompositeOperation = 'copy'; c.drawImage(art, 0, 0); c.globalCompositeOperation = 'source-atop'; c.fillStyle = '#d8fbff'; c.fillRect(0, 0, N, N); }
}
const tipOf = (P, yaw, S) => { const m = build(P, S.t, false, null), v = m.parts[0].fin(at({ o: m.hand, r: P.gun }, [0, 30, 0.6])).map(t => t * 0.93), [x, y] = rot(v[0], v[1], rad(yaw - 90)); return [x, y, v[2] * KZ]; };
/* 총구. 래밍하며 쏠 때는 어깨를 앞세운 자세의 총 끝. 빔과 탄의 그림에만 쓰이고 맞히는 판정과는 상관없음 */
export function muzzle(S, ram) { const q = target(S, ram), P = { ...q.P, yaw: q.P.yaw + q.h }; return tipOf(rush.on && ram ? { ...shooting(P), fan: null, style: 3, wear: 0 } : q.P, P.yaw, S); }
export function ghost() {
  const c = pool[slot++ % pool.length], x = c.getContext('2d');
  x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, N, N); x.drawImage(art, 0, 0);
  x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(133,183,235,.8)'; x.fillRect(0, 0, N, N);
  return c;
}
