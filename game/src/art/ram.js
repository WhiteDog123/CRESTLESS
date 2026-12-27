/* 래밍하는 기사(ram 단계). 준비되면 몸을 낮추고 왼 어깨를 앞세우며, 분사가 금색으로 바뀌어 길어짐. 날개는 부스트할 때처럼 뒤로 젖힘
   준비되는 때, 빠르기, 피해는 규칙의 것이고 여기서는 모습만 정함. S 의 값과 난수는 건드리지 않음. 공기와 땅은 fx/ram.js */
import { lim, pose } from './hero-poses.js';
import { cl, deg, mix, smooth, tz, wrap } from './sprite.js';
const { exp, max, min, sin, abs } = Math;
/* fx/ram.js 가 적음. ready 지금 준비되어 달리는지, since 준비된 때, broke 마지막으로 부딪힌 때, ended 끝난 때, how 왜 끝났는지(hit 들이받음, wall 벽, end 풀림), way 달리는 쪽. 뒤의 셋은 달리며 공격하는 동안의 것: from, till 처음과 마지막 때, cut 베는 중인지 */
export const IDLE = { ready: false, since: -9, broke: -9, ended: -9, how: '', way: 0, from: -9, till: -9, cut: false }, ram = { on: false, ...IDLE };
export const LOCK = 0.17; /* 준비된 뒤 분사가 더 길어지고 양옆의 땅이 솟기 시작하기까지 */

/* q0: 원래 정한 자세, q: 타격(strike)까지 정한 것. 몸은 곧게 폄. 어깨를 앞세우는 자세와 금색 분사는 그릴 때 lunge 와 gild 가 얹음 */
export function charge(S, q0, q) {
  if (!q0.k.startsWith('ram') || q.k !== q0.k) return q.P.gold ? { ...q, P: { ...q.P, gold: 0 } } : q;
  const P = q0.P, a = S.t - ram.since, kick = a > LOCK ? exp(-(a - LOCK) * 9) : 0; return { ...q0, P: { ...P, gold: 0, tor: q0.k === 'ram' ? [P.tor[0] - 3, 0, 0] : P.tor, flame: 1.35 + 0.75 * smooth((a - 0.12) / 0.08) + 0.9 * kick } };
}

/* 어깨로 들이받기: 몸을 낮추고 왼 어깨를 앞으로, 무기를 든 팔은 뒤로 */
const SHOULDER = pose({ jet: [-84, 3], lock: 1, gold: 1, flame: 1.35, calf: 0.3, pel: [-34, 0, 26], tor: [-50, 0, 66], twist: 66, head: [-4, 0, 0], gun: [-8, 0, 158], lift: 2, R: lim([-58, 30, 0], [-38, 18, 0], [-46, 10, 0], [-74, 6, 0], [-52, 0, 0]), L: lim([18, 8, 0], [122, -30, 0], [62, 8, 0], [-30, 6, 0], [-22, 0, 0]) });
const EASE = 0.12; /* 부딪히지 않고 풀렸을 때 본래 자세로 돌아가는 시간 */
const out3 = u => 1 - (1 - cl(u)) ** 3, turned = (L, d) => ({ th: tz(L.th, d), sh: tz(L.sh, d), ft: tz(L.ft, d) });
/* 달리며 베거나 쏘는 정도 0~1. 무기를 든 쪽은 공격 동작을, 다리와 앞의 팔은 어깨 자세를 따름 */
function acting(S) {
  const cut = !!S.swing, on = cut || S.weapon === 1 && (S.rmb || S.t - S.fireA < 0.45 && S.t >= S.fireA);
  if (on) { if (S.t - ram.till > 0.03 || S.t < ram.from) ram.from = S.t; ram.till = S.t; ram.cut = cut; }
  return S.t < ram.from ? 0 : on ? cut ? cl((S.t - ram.from) / 0.03 + 0.4) : 1 : 1 - cl((S.t - ram.till) / 0.14);
}
/* 베기: 몸은 칼 쪽을 보고, 다리와 분사는 달리는 쪽 */
function slashing(P) { const M = SHOULDER, d = wrap(deg(ram.way) - P.yaw); return { ...P, pel: [M.pel[0] * 0.6, 0, M.pel[2] * 0.4 + d], lift: M.lift, calf: M.calf, lock: 0.6, R: { ...P.R, ...turned(M.R, d) }, L: { ...P.L, ...turned(M.L, d) } }; }
/* 쏘기: 총을 든 팔만 겨누고 앞의 팔과 낮춘 몸은 그대로 */
export function shooting(P) { const M = SHOULDER, e = M.tor[2] * 0.35; return { ...P, pel: M.pel, tor: [M.tor[0] * 0.8, 0, P.tor[2] + e], twist: (P.twist || 0) + e, head: [M.head[0], 0, P.head[2]], lift: M.lift, calf: M.calf, lock: 1, R: { ...M.R, ua: tz(P.R.ua, -e * 0.4), fa: tz(P.R.fa, -e * 0.2) }, L: M.L }; }
/* P: 규칙이 정한 자세, k: 그 이름. 어깨를 앞세운 자세를 돌려줌. 막기, 패링, 맞기, 대시와 3타의 회전에서는 null 이라 본래 자세 그대로.
   급하게 돌 때는 도는 자세가 더 보임 */
export function lunge(S, P, k) {
  const left = ram.ready ? 1 : ram.how === 'end' ? 1 - cl((S.t - ram.ended) / EASE) : 0;
  if (!left || !(ram.ready ? /^(ram|s[01]$|slam)/ : /^(boost|skid|stand|sprint|ninja)/).test(k)) return null;
  const a = S.t - ram.since, u = out3(a / 0.11) * (1 - 0.7 * cl(abs(S.turnS || 0))) * left, base = { ...P, twist: P.twist || 0 }, pop = 1 + 0.22 * exp(-a * 16) * sin(min(a, 0.2) * 30);
  let Q = mix(base, { ...SHOULDER, yaw: P.yaw, blade: P.blade }, u); const v = ram.ready ? acting(S) : 0;
  if (v > 0) Q = mix(Q, ram.cut ? slashing(base) : shooting(base), v);
  return { ...Q, flame: ram.ready ? max(P.flame, 1.9) * pop : Q.flame, gold: ram.ready ? 1 : 0, style: 3 };
}
/* 어깨 자세가 아닐 때도 준비된 동안의 분사는 금색 */
export const gild = parts => ram.on && ram.ready ? parts.map(p => p.m === 'F' ? { ...p, m: 'G' } : p) : parts;
