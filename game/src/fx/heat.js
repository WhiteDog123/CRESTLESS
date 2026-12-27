/* 충격파와 열기. 터지는 순간 투명한 고리가 화면을 밀고, 고리가 지난 자리에서 풀이 눕고 자갈이 튀고, 식는 잔해와 쏜 뒤의 총신에 아지랑이가 핌. 화면을 미는 셈은 kit/shock.js
   규칙과 S 의 값은 건드리지 않음. 수치는 data/look.js, 어디서 터졌는지는 bang.js */
import { Shock } from '../../kit/shock.js';
import { hash } from '../art/shapes.js';
import { DATA, H, K, W, calm, g } from '../core/config.js';
import { STAGES } from '../core/stages.js';
import { Ruin, S } from '../core/state.js';
import { drawBody } from '../view/actors.js';
import { FULL, SHADE, sunAt } from '../core/sun.js';
import { bangs } from './bang.js';
import { cl, out3 } from './dots.js';
import { turning } from './late.js';
const { abs, ceil, cos, floor, hypot, max, min, round, sign, sin, PI } = Math, D = DATA.look.heat;

/* ---------- 물결: 폭발마다 하나, 패링마다 하나 ---------- */
const LONG = 0.42, REST = 0.8, waves = []; /* 끝까지 퍼지는 시간, 풀과 자갈이 마저 움직이는 시간 */
const F = Shock(g, { squash: K, long: LONG, soon: 0.07, gone: 0.3, band: D.band, strength: D.push }), { reach, late } = F; /* 불꽃의 고리를 앞지른 뒤부터 보임 */
let met = -9, known = new WeakSet();
export function heatStep(dt) {
  for (const o of waves) o.t += dt; for (let i = waves.length; i--;) if (waves[i].t > LONG + REST) waves.splice(i, 1);
  for (const b of bangs) if (!known.has(b)) { known.add(b); waves.push({ x: b.x, y: b.y, t: b.t, far: D.far[b.grade], p: D.power[b.grade], heavy: b.grade > 1, fire: b.grade > 1 ? 0 : DATA.look.blast.ring * (b.grade ? 1.35 : 1) ** 0.8 }); }
  if (S.parryA !== met) { met = S.parryA; if (D.parry && met > 0 && S.t - met < 0.05) waves.push({ x: S.x + cos(S.face) * 30, y: S.y + sin(S.face) * 30, t: dt, far: D.parryFar, p: D.parryPower, heavy: false, fire: 0 }); }
}
/* 화면을 떠서 옮기는 첫 순간의 멈칫함을 미리 치름. view/warm.js 가 부름 */
export const warmHeat = () => F.warm();
export const pushing = () => waves; /* 검사용 */
export function heatReset() { waves.length = 0; met = S.parryA; F.reset(); }

/* ---------- 화면을 미는 고리 ---------- */
export function drawPush() {
  if (!STAGES.heat || calm || !waves.length) return;
  const spare = S.shots.filter(b => !b.mine).map(b => [b.x, b.y * K - (b.h || 20)]), done = F.push(waves, S.t, { spare, still: S.dead ? null : [S.x, S.y * K] }); /* 적의 탄은 건드리지 않음 */
  if (done && !S.dead && !turning() && !(S.stop > 0) && done.on.some(o => abs(hypot(S.x - o.x, S.y - 14 - o.y) - reach(o)) < done.band + 34) && !covered()) drawBody(); /* 기사는 일그러지지 않음 */
}
/* 기사 앞에 벽이나 적이 서 있으면 다시 그리지 않음 */
const covered = () => Ruin.props.some(b => b.tall && b.a < 0.99 && S.x > b.x - 30 && S.x < b.x + b.w + 30) || S.foes.some(e => e.y > S.y && e.y - S.y < 110 && abs(e.x - S.x) < 60);
/* ---------- 자갈: 고리가 지난 자리에서 튀었다 떨어짐. 자리는 터질 때 한 번만 정함 ---------- */
const FALL = 0.5, STEP = 14, TONE = [SHADE, FULL].map(T => ['#4b463a', '#a8a08a', '#d3ccb4'].map(c => `rgb(${T.map((v, i) => min(255, parseInt(c.slice(1 + i * 2, 3 + i * 2), 16) * v) | 0).join()})`));
function strew(o) {
  o.stones = []; const N = ceil(o.far / STEP), i0 = floor(o.x / STEP), j0 = floor(o.y / STEP), most = D.stone[o.heavy ? 1 : 0], walls = Ruin.gap ? Ruin.props.flatMap(p => p.own).filter(q => hypot(q.x - o.x, q.y - o.y) < o.far + q.hw + q.hd + q.rr + 20) : [];
  for (let j = -N; j <= N; j++) for (let i = -N; i <= N; i++) {
    const a = i0 + i, b = j0 + j, k = hash(a, b); if (k > most) continue; const x = (a + hash(a, b + 50)) * STEP, y = (b + hash(a + 50, b)) * STEP, dx = x - o.x, dy = y - o.y, d = hypot(dx, dy); if (d > o.far * 0.94 || d < 22 || walls.some(q => Ruin.gap(q, x, y) < 6)) continue; const p = o.p * (1 - d / o.far * 0.55);
    o.stones.push({ x, y, ux: dx / d, uy: dy / d, at: late(d, o.far) + 0.02, go: (16 + 22 * hash(b, a)) * p, z: (10 + 14 * hash(a, 9)) * p, s: k < 0.05 ? 6 : k < 0.13 ? 5 : 4, T: TONE[sunAt(x, y) ? 1 : 0] });
  }
}
export function drawStones() {
  if (!STAGES.heat) return;
  for (const o of waves) {
    if (o.t < 0) continue; if (!o.stones) strew(o);
    for (const e of o.stones) {
      const t = o.t - e.at; if (t < 0 || t > FALL) continue; const u = t / FALL, hop = u < 0.62 ? sin(PI * u / 0.62) : 0.22 * sin(PI * (u - 0.62) / 0.38), go = e.go * out3(u * 1.15), x = round(e.x + e.ux * go), y = round((e.y + e.uy * go) * K), z = round(e.z * hop), s = u > 0.86 ? e.s - 1 : e.s; if (x < S.cx - 8 || x > S.cx + W + 8 || y < S.cy - 8 || y > S.cy + H + 30) continue;
      g.fillStyle = 'rgba(20,24,34,.28)'; g.fillRect(x, y, s + 1, 1); g.fillStyle = e.T[0]; g.fillRect(x, y - z - s + 2, s, s - 1); g.fillRect(x + 1, y - z - s + 1, s - 2, 1); g.fillStyle = e.T[1]; g.fillRect(x + 1, y - z - s + 2, s - 2, s - 3); g.fillStyle = e.T[2]; g.fillRect(x + 1, y - z - s + 2, 2, 1);
    }
  }
}

/* ---------- 풀: 고리가 지날 때 바깥으로 눕고, 되튕겼다가 섬. fx/effects.js 의 sway 가 부름 ---------- */
const whip = t => t < 0.2 ? sin(PI / 2 * min(1, t / 0.07)) * D.bend : -0.6 * D.bend * sin((t - 0.2) / 0.55 * PI * 2 - PI / 2 - 0.2) * (1 - (t - 0.2) / 0.55);
export function comb(q) {
  if (!waves.length || calm) return null; let b = 0;
  for (const o of waves) {
    const dx = q.x - o.x, dy = q.y - o.y; if (o.t < 0 || abs(dx) > o.far || abs(dy) > o.far) continue; const d = hypot(dx, dy) || 1; if (d >= o.far) continue; const t = o.t - late(d, o.far); if (t < 0 || t > 0.75) continue;
    b += whip(t) * (abs(dx) > 4 ? sign(dx) * max(0.45, abs(dx / d)) : 0.45) * o.p * (1 - d / o.far * 0.4);
  }
  return b ? [b, 0, 0] : null;
}

/* ---------- 아지랑이: 두 도트 높이의 줄이 좌우로 한 도트씩 흔들림. 앞에 선 것은 흔들리지 않게 깊이의 차례에 끼움 ---------- */
export function listHaze(list) {
  if (!STAGES.heat || calm) return; let left = 4;
  for (let i = bangs.length; i-- && left;) {
    const o = bangs[i], big = o.grade > 1, t = o.t - (big ? 0.9 : 0.3), a = min(1, t / 0.35) * cl((D.cool - t) / 1.6); if (a <= 0.08 || !S.wrecks.includes(o.w)) continue; left--; const v = big ? 1.7 : 1;
    const p = S.spear, deep = p && p.t > 0 && abs(p.x - o.x) < 110 ? min(o.y + 0.4, p.y - 1) : o.y + 0.4; /* 보스의 창은 일렁이지 않게 늘 그 뒤에 */
    if (seen(o.x, o.y * K + 8, 72 * v, 96 * v)) list.push([deep, () => F.haze(o.x, o.y * K + 8, 72 * v, 96 * v, a, o.x % 7, S.t)]);
  }
  const t = S.t - S.fireA, a = 1 - t / 1.1; if (!S.fireCrit || S.dead || t <= 0.12 || a <= 0) return; const x = S.x + cos(S.face) * 34, y = S.y + sin(S.face) * 34; list.push([y + 0.4, () => F.haze(x, y * K - 16, 44, 50, a, 5, S.t)]);
}
const seen = (x, y, w, h) => x > S.cx - w / 2 && x < S.cx + W + w / 2 && y > S.cy && y < S.cy + H + h;
