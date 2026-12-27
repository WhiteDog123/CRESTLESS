/* 폐허가 무너짐(crumble 단계): 보스와 래밍이 들이받으면 윗돌이 밀린 쪽으로 날아가고 벽에 이가 빠짐. 쓰러진 기둥과 거대 기계는 금만 가고, 돌격기와 사격과 폭발은 부스러기만 튐
   규칙이 한 일을 지켜보기만 함. 부서진 자리도 그대로 길을 막음. 난수를 쓰지 않음. 부서진 벽과 땅의 그림은 view/broken.js, 수치는 data/look.js */
import { hash } from '../art/shapes.js';
import { b } from '../art/sprite.js';
import { DATA, H, K, MH, MW, W, g } from '../core/config.js';
import { FOES } from '../core/registry.js';
import { ROCKS, S, bend, gap, ramming } from '../core/state.js';
import { RUINS, drawLoose, flying as airborne, mend, relayLater, rockPics, shards, shown, spill } from '../view/broken.js';
import { clear, sunAt } from '../view/sky.js';
import { clod, from, puff } from './ground.js';
const { abs, atan2, cos, floor, hypot, max, min, round, sign, sin, sqrt, PI } = Math, D = DATA.look.crumble, SC = 0.93, FALL = 620;

const ruinOf = new Map(RUINS.flatMap(r => r.q.own.map(o => [o, r]))), POWER = { boss: 3, ram: 2, charge: 1, shot: 1, blast: 1 };
let now = 0, serial = 0, stones = [], seen = new WeakMap(), ramAt = -9, ram = null;
const worldOf = (r, u, v) => { const c = cos(r.m.yaw), s = sin(r.m.yaw); return [r.m.at[0] + (u * c - v * s) * SC, r.m.at[1] + (u * s + v * c) * SC]; };

/* ---------- 부서짐 ---------- */
/* 벽 r 의 (x, y) 를 a 쪽으로 때림 */
function smash(r, x, y, a, type) {
  if (now - r.hurt < 0.35) return; r.hurt = now; from('crumble'); const c = cos(a), s = sin(a), power = POWER[type], z = type === 'shot' ? 20 : 26;
  for (let i = 0; i < 3 + power * 2; i++) { const v = 60 + hash(++serial, 1) * 130, q = a + (type === 'shot' ? PI : 0) + (hash(serial, 2) - 0.5) * 2; clod(x + c * 12, y + s * 12, cos(q) * v, sin(q) * v, z * 4 + hash(serial, 3) * 120, false, 2 + floor(hash(serial, 4) * 3)); }
  if (power < 2) return; const edge = r.t === 'wall' ? r.n * 11.5 - 4 : r.t === 'giant' ? 34 : r.t === 'log' ? 46 : 5, U = max(-edge, min(edge, bend(r.rock, x, y)[0] / SC + (r.t === 'wall' ? 2 : 0)));
  if (r.stones.length) { if (r.broken && !r.notch.every(n => abs(n - U) > 34)) return; topple(r, U, c, s, power); relayLater(r); }
  else if (r.marks.length < 4) { const n = r.marks.length; r.marks.push({ u: U + (hash(r.i, n) - 0.5) * 16, z: r.t === 'log' ? 13 : 24 + hash(r.i, n + 6) * 14, power, seed: r.i * 13 + n * 7 }); } else return;
  r.hit = true; r.skin = r.parts = null;
}
/* 맞은 곳에서 멀수록 높이 남음 */
function topple(r, U, c, s, power) {
  const was = r.cut, wall = r.t === 'wall', mid = (r.n - 1) / 2; r.broken = true; r.notch.push(U);
  r.cut = wall ? Array.from({ length: r.n }, (_, k) => min(was ? was[k] : 99, 1 + floor(max(0, abs((k - mid) * 23 - U) / 23 - 0.75) / D.slope))) : [1];
  const gone = wall ? r.stones.filter(o => o.p.m === 'S' && o.j >= r.cut[o.s] && !(was && o.j >= was[o.s])) : was ? [] : Array.from({ length: r.n }, (_, i) => ({ j: 1 + i, p: { x: 0, y: 0, z: 40 + i * 20 } }));
  gone.forEach((o, n) => {
    const [x, y] = worldOf(r, o.p.x, o.p.y), d = wall ? abs(o.p.x - U) / 23 : 0, e2 = hash(n, r.i + 21) - 0.5, v = D.speed * (1 + hash(n, r.i + 20)) * (1 - min(0.55, d * 0.16)) * (0.8 + power * 0.12);
    toss(r, x, y, o.p.z, c * v - s * e2 * 150, s * v + c * e2 * 150, D.up + 130 * hash(n, 5) + o.j * 12, wall ? 0 : 1, d * 0.018);
  });
  for (let k = 0; k < 6; k++) { const e = hash(k, r.i + 40 + r.notch.length), w = hash(k, r.i + 41) > 0.35 ? 1 : -1, big = 10 + hash(k, r.i + 42) * 6, up = wall && k % 5 === 4; r.pile.push(b(hash(k, r.i + 43) > 0.82 ? 'M' : 'S', wall ? U + (e - 0.5) * 44 : cos(k * 1.3) * 12, wall ? up ? 0 : w * (13 + e * 4) : sin(k * 1.3) * 12, up ? 21 : big * 0.35, big * 1.3, big, big * 0.8, { rz: e * 90, rx: (e - 0.5) * 24, tw: 0.8, td: 0.8 })); } /* 부서진 자리에 쌓이는 돌 */
  for (let k = 0; k < D.dust; k++) { const [x, y] = worldOf(r, wall ? U + (k - 2) * 12 : 0, 14 * (k % 2 ? 1 : -1)), q = k * 2.4; puff(x, y, 4, cos(q) * 34 + c * 30, sin(q) * 26 + s * 30, 14, 8 + 5 * hash(k, 6), 0.6 + 0.3 * hash(k, 7), 3); }
}
/* 돌 하나가 날아감. 다른 벽 위에는 떨어지지 않게 조금 옮김 */
function toss(r, x, y, z, vx, vy, vz, k, late) {
  const T = (vz + sqrt(vz * vz + 2 * FALL * max(0, z - 4))) / FALL; let X = x + vx * T, Y = y + vy * T; for (let n = 0; n < 5 && ROCKS.some(o => abs(o.x - X) + abs(o.y - Y) < 200 && gap(o, X, Y) < 5); n++) { X += sign(vx || 1) * 6; Y += sign(vy || 1) * 8; }
  X = max(40, min(MW - 40, X)); Y = max(108, min(MH - 50, Y)); serial++; stones.push({ r, x, y, z, vx: (X - x) / T, vy: (Y - y) / T, vz, T, k, t0: now + late, f: floor(hash(serial, 8) * 10), spin: 7 + hash(serial, 9) * 9, X, Y, thin: 0, seed: serial * 5 });
}

/* ---------- 무엇이 부딪혔는지 지켜봄 ---------- */
const at = (x, y, pad) => { for (const o of ROCKS) if (abs(o.x - x) + abs(o.y - y) < 320 && gap(o, x, y) < pad) return ruinOf.get(o) || null; return null; };
function watch() {
  for (const e of S.foes) {
    if (e.drop > 0) continue; if (e.state !== 'rush') { seen.delete(e); continue; } const c = cos(e.face), s = sin(e.face), done = seen.get(e) || new Set(); seen.set(e, done); /* 한 번의 돌진에 벽 하나는 한 번만 */
    const hit = (d, pad, q, type) => { const r = at(e.x + c * d, e.y + s * d, pad); if (r && !done.has(r)) { done.add(r); smash(r, e.x + c * q, e.y + s * q, e.face, type); } };
    if (FOES[e.kind].heavy) for (let q = 20; q <= 130; q += 22) hit(q, 10, q, 'boss'); /* 창끝이 먼저 닿음 */ else hit(10, 16, 20, 'charge');
  }
  if (ram && now - ramAt > 0.3) { const [c, s] = ram, r = at(S.x + c * 7, S.y + s * 7, 13); if (r) { ramAt = now; smash(r, S.x + c * 20, S.y + s * 20, atan2(s, c), 'ram'); } } /* 부딪히면 힘과 방향이 곧바로 바뀌므로 바로 앞 순간의 것을 씀 */
  ram = ramming() ? [S.dx, S.dy] : null;
  for (const o of S.beams) if (o.crit && !seen.has(o)) { seen.set(o, 1); const r = at(o.x2, o.y2, 5); if (r) smash(r, o.x2, o.y2, atan2(o.y2 - o.y1, o.x2 - o.x1), 'shot'); }
  for (const w of S.wrecks) if (!seen.has(w)) {
    seen.set(w, 1); const big = FOES[w.kind].heavy; if (w.age > 0.1 || big && !w.scorch) continue;
    for (const r of RUINS) if (min(...r.q.own.map(o => gap(o, w.x, w.y))) < (big ? 130 : 74)) smash(r, r.rock.x * 0.4 + w.x * 0.6, r.rock.y * 0.4 + w.y * 0.6, atan2(r.rock.y - w.y, r.rock.x - w.x), big ? 'boss' : 'blast');
  }
}
/* 단계를 꺼도 무엇이 부서졌는지는 계속 적어, 켜는 순간 바로 보임 */
export function crumbleStep(dt) {
  now += dt; watch(); if (!stones.length) return;
  stones = stones.filter(o => { if (now < o.t0 + o.T) return true; from('crumble'); spill(o.r, o.X, o.Y, D.crumbs, o.seed, 0.2); if (o.seed % 2) puff(o.X, o.Y, 2, 20, 8, 10, 6, 0.45, 3); clod(o.X, o.Y, (hash(o.seed, 1) - 0.5) * 120, (hash(o.seed, 2) - 0.5) * 120, 100, false, 2); relayLater(o.r); return false; });
  airborne(stones.length > 0);
}
/* 다시 시작하면 뜰은 처음의 모습 */
export function crumbleReset() { now = serial = 0; stones = []; ramAt = -9; ram = null; mend(); }

/* ---------- 그리기: 날아가는 돌. 적, 예고, 탄, 기사 앞을 지나는 돌은 비침 ---------- */
const WARN = ['wind', 'aim', 'still'];
function veils(x, Y, r) {
  if (hypot(S.x - x, S.y * K - 24 - Y) < r + 22) return true; for (const o of S.shots) if (!o.mine && hypot(o.x - x, o.y * K - 20 - Y) < r + 16) return true;
  for (const e of S.foes) { if (e.drop > 0) continue; if (!FOES[e.kind].heavy && hypot(e.x - x, e.y * K - 20 - Y) < r + 22) return true; if (WARN.includes(e.state)) { const c = cos(e.face), s = sin(e.face), dx = x - e.x, dy = Y / K - e.y, u = dx * c + dy * s; if (u > 0 && u < 420 && abs(dy * c - dx * s) < r + 26) return true; } } return false;
}
const near = o => o.x > S.cx - 300 && o.x < S.cx + W + 300 && o.y * K > S.cy - 200 && o.y * K < S.cy + H + 300;
export function drawFallen() {
  if (!shown()) return; if (shards.length) drawLoose(sunAt);
  g.fillStyle = 'rgba(20,26,22,.34)'; for (const o of stones) if (near(o)) { const t = max(0, now - o.t0), x = o.x + o.vx * t, y = (o.y + o.vy * t) * K; g.fillRect(round(x - 8), round(y - 2), 17, 5); g.fillRect(round(x - 5), round(y - 4), 11, 9); }
}
let last = 0;
export function listCrumble(list) {
  const gone = min(0.05, max(0, now - last)); last = now; if (!stones.length || !shown()) return; const P = rockPics();
  for (const o of stones) {
    if (!near(o)) continue; const t = max(0, now - o.t0), x = o.x + o.vx * t, y = o.y + o.vy * t, z = max(3, o.z + o.vz * t - FALL / 2 * t * t), Y = y * K - z * 0.8 * SC; o.thin += ((veils(x, Y, 12) ? 1 : 0) - o.thin) * min(1, gone * 18);
    const c = P[o.k][floor(o.f + t * o.spin) % 10][clear(x, y) ? 0 : 1]; list.push([y + 4, () => { g.globalAlpha = 1 - 0.68 * o.thin; g.drawImage(c, round(x) - 24, round(Y) - 26); g.globalAlpha = 1; }]);
  }
}
/* 부서진 수. 검사용 */
export const ruined = () => ({ broken: RUINS.filter(r => r.broken).length, marks: RUINS.reduce((n, r) => n + r.marks.length, 0), flying: stones.length, shards: shards.length });
