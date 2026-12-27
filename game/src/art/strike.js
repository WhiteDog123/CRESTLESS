/* 때리는 순간의 자세(strike 단계). 깊게 비틀어 준비하고, 중간 동작 없이 타격으로 건너뛰고, 닿는 순간에만 팔과 칼이 늘어남. 3타 뒤에는 잠깐 디뎠다가 부드럽게 풀림
   맞는 때와 후딜은 규칙(core/moves.js)의 것이고 여기서는 모습만 정함. S 의 값과 난수는 건드리지 않음. 수치는 data/look.js 의 strike */
import { GUARD, KICK, RAM, REST, SPIN, cut, legs, lim, pose } from './hero-poses.js';
import { cl, deg, fast, mix, smooth, wrap } from './sprite.js';
const { exp, max, min } = Math;
/* ram: 마지막으로 들이받은 때(fx/strike.js 가 적음). 수치는 view/draw.js 가 data/look.js 의 값을 넣음 */
export const strike = { on: false, ram: -9, arm: 0.2, blade: 0.27, keep: 0.12, ease: 0.36 };

/* 바깥에서 받은 다리만 갈아 끼움 */
const feet = q => ({ th: q.th, sh: q.sh, ft: q.ft });
const LUNGE = [[[-52, 12, 0], [-62, 8, 0], [-62, 0, 10]], [[80, 12, 0], [4, 8, 0], [0, 0, -6]]], COIL = [[[-6, 16, 0], [-58, 10, 0], [-10, 0, 14]], [[40, 14, 0], [-4, 8, 0], [0, 0, -6]]], WIDE = [[[-46, 34, 0], [-64, 26, 0], [-40, 0, 10]], [[66, 22, 0], [-18, 14, 0], [0, 0, -10]]];
const body = (yaw, pitch, L, o) => { const P = cut(yaw, pitch); return { ...P, ...legs(P, ...L), ...o }; };

/* ---------- 사벨. 판정이 생기는 0.05초에 맞춰 0.04초에 건너뜀 ---------- */
const JUMP = 0.04, LAND = 0.526, TURNED = 655;
export const WINDUP = 0.075; /* 3타가 돌기 시작하기까지. 그동안 칼빛은 없음 */
/* 1, 2타를 이 자세로 그릴 때인지. 부스트 중에는 몸이 떠 있어 원래 자세 */
export const striking = (S, w) => strike.on && !(S.boost && w.i < 2);
/* [팔, 칼]이 늘어나는 비율 */
export const reachOf = (i, t, D) => {
  if (i === 2) { const u = t / D, e = smooth(u * 7) * (1 - smooth((u - 0.46) * 6)); return [1 + strike.arm * 0.7 * e, 1 + strike.blade * 0.6 * e]; }
  const e = t < 0.05 ? smooth((t - 0.022) / 0.018) : exp(-((max(0, t - 0.085) / 0.05) ** 2)); return [1 + strike.arm * e, 1 + strike.blade * e];
};
const ready = i => { const s = i ? -1 : 1; return body(i ? -122 : 128, i ? 6 : 10, COIL, { pel: [-8, 6 * s, 44 * s], tor: [-10, 10 * s, 74 * s], push: -6 }); };
/* 허리가 먼저, 어깨가 조금 늦게 */
const struck = (i, t) => { const s = i ? -1 : 1, g = fast((t - JUMP) * 9), k = 6 * g; return body(i ? 100 + k : -90 - k, i ? 6 : -4, LUNGE, { pel: [-22, -4 * s, -40 * s], tor: [-36, -8 * s, -(54 + 22 * g) * s], push: 5 + 4 * g }); };
const whirl = (P, u) => {
  const c = 1 - smooth(u * 11), e = smooth((u - 0.5) / 0.16), mid = smooth(u * 9) * (1 - e), wide = legs(P, ...WIDE), low = legs(P, ...COIL), end = legs(P, ...LUNGE), leg = k => feet(mix(mix(wide[k], low[k], c), end[k], e));
  return { ...P, pel: [-10 - 10 * e, 10 * mid, 14 + 28 * c + 12 * e], tor: [-20 - 18 * e - 8 * mid, 14 * mid, 30 + 48 * c + 24 * e], R: { ...P.R, ...leg('R') }, L: { ...P.L, ...leg('L') } };
};
const WOUND = { ...body(122, 8, COIL, { pel: [-10, 0, 42], tor: [-20, 0, 78], push: -6 }), wing: 0 }, STEPPED = body(84, -6, LUNGE, { pel: [-22, 0, 26], tor: [-38, 0, 52], push: 7 });
const spun = (t, D) => { const u = cl(t / D), P = SPIN(u); return t < WINDUP ? WOUND : -P.yaw < TURNED ? whirl(P, u) : { ...STEPPED, yaw: -720, blade: P.blade, wing: P.wing }; };
/* 다 돌고 디디면 keep 만큼만 붙들었다가 ease 에 걸쳐 평소 자세로 */
const loose = (S, w) => { const P = spun(w.t, w.d.t), e = smooth((w.t - LAND * w.d.t - strike.keep) / strike.ease); return e > 0 ? mix({ ...P, yaw: 0 }, { ...REST, yaw: REST.yaw + wrap(deg(S.face) - deg(w.a)) }, e) : P; };
/* 칼빛이 지나갈 자세. 몸은 건너뛰어도 칼빛은 온전한 호로 한 번에 그어짐 */
export const sweepAt = (i, t, D) => {
  if (i === 2) { const P = spun(t, D); return -SPIN(cl(t / D)).yaw < TURNED ? P : { ...P, yaw: -min(720, TURNED + (t / D - LAND) / 0.02 * 65) }; }
  const a = ready(i), z = struck(i, t), u = cl((t - JUMP) / 0.012); return { ...mix(a, z, u), gun: mix(a.gun, z.gun, u) };
};

/* ---------- 래밍과 사격 ---------- */
const SLAM = pose(RAM, { pel: [-34, 0, 34], tor: [-48, 0, 66], head: [-4, 0, 4], jet: [-70, 14], push: 8, lift: 3, lock: 0, wing: 0.55, L: { ...GUARD.L, ua: [60, 14, 0], fa: [112, -30, 0], th: [70, 10, 0], sh: [-20, 8, 0], ft: [-10, 0, 0] }, R: lim([-40, 40, 0], [-6, 26, 0], [-52, 10, 0], [-66, 8, 0], [-66, 0, 0]) });
const BRACE = { R: { ...KICK.R, ua: [60, 34, 16], fa: [112, 16, 10], th: [-46, 14, 0], sh: [-54, 8, 0], ft: [-14, 0, 24] }, L: { ...KICK.L, th: [54, 14, 0], sh: [10, 8, 0], ft: [14, 0, -6] } };
const FREE = /^(boost|ram|stand|sprint|ninja|skid|aim|shot)/;

/* q: 원래 정한 자세(hero-poses.js 의 target). → 때리는 순간이면 바꾼 것. arm 은 [팔, 칼]의 비율, tail 은 몸 뒤쪽이 늘어나는 정도 */
export function plan(S, q) {
  const w = S.swing; if (w && striking(S, w)) return { ...q, P: w.i === 2 ? loose(S, w) : w.t < JUMP ? ready(w.i) : struck(w.i, w.t), tr: 0, arm: reachOf(w.i, w.t, w.d.t), past: g => w.t < g ? null : { ...sweepAt(w.i, w.t - g, w.d.t), arm: reachOf(w.i, w.t - g, w.d.t) } };
  const r = S.t - strike.ram; if (r >= 0 && r < 0.2 && !(S.dash > 0) && FREE.test(q.k)) return { k: 'slam', P: { ...SLAM, push: 5 + 5 * fast(r * 11) }, tr: 0, h: deg(S.way), tail: 0.3 * exp(-r * 13) };
  if (q.k === 'ram') return { ...q, P: { ...q.P, pel: [q.P.pel[0] + 6, 0, q.P.pel[2] - 20], tor: [q.P.tor[0] + 6, 0, q.P.tor[2] - 36] } }; /* 들이받기 전에 어깨를 당겨 둠 */
  const f = S.t - S.fireA; if (S.weapon !== 1 || !(f >= 0 && f < 0.7) || S.boost || S.moving || !/^(aim|shot)/.test(q.k)) return q;
  const big = S.fireCrit, Q = q.P, arm = [f < 0.05 ? 1.12 : 1 - (big ? 0.34 : 0.3) * exp(-max(0, f - (big ? 0.17 : 0.07)) * 13), 1];
  if (f < 0.05) return { ...q, arm, P: big ? Q : { ...Q, tor: [2, 0, -28], gun: [8, 0, 0], push: -3 } }; /* 밀리기 직전에 몸을 앞으로 실음 */
  const u = 1 - smooth((f - (big ? 0.24 : 0.09)) / (big ? 0.4 : 0.34)), k = big ? 1.15 : 1; if (!u) return { ...q, arm };
  return { ...q, arm, P: { ...Q, pel: [Q.pel[0], 0, Q.pel[2] - 26 * u * k], tor: [Q.tor[0] + 4 * u, 8 * u, Q.tor[2] - 32 * u * k], push: Q.push - 4 * u, R: mix(Q.R, BRACE.R, u), L: { ...Q.L, ...feet(mix(Q.L, BRACE.L, u)) } } };
}
