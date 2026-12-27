/* 라이플 일반 사격 한 발을 차례로 보여 줌: 총구의 빛과 튀는 총신 → 날아가는 탄 → 탄이 닿은 뒤에 튀는 맞은 자리
   피해와 판정은 쏘는 순간 바로이고 그림만 뒤따름. 조준 사격은 fx/shot.js. 총신이 튀는 자세는 art/hero-poses.js 의 jolted. 수치는 data/look.js
   적에게 맞은 자리의 조각은 impact 단계가 켜져 있으면 그쪽(fx/impact.js)이 맡고, 탄이 닿을 때까지 flight.wait 만큼 기다림 */
import { RUT } from '../art/dirt.js';
import { hash } from '../art/shapes.js';
import { DATA, H, K, VH, W, g } from '../core/config.js';
import { FOES } from '../core/registry.js';
import { STAGES } from '../core/stages.js';
import { S } from '../core/state.js';
import { cl, dash, disc, out3, px, spike } from './dots.js';
import { aside, clod, grassy, keep, press, puff, rnd } from './ground.js';
const { sin, cos, hypot, max, min, floor, round, abs, sign, atan2, exp, PI } = Math, D = DATA.look.rifle;
const W0 = '#ffffff', W1 = '#d8f0ff', B1 = '#8fc8ff', B2 = '#4a94f0', PALE = [165, 205, 255], TALL = 20;
const shots = [], bits = [], pocks = []; let count = 0;

/* ---------- 한 발 ---------- */
/* 총구 from 에서 땅의 한 점까지 탄이 눈에 보이게 날아가는 시간 */
const timeOf = long => max(D.soon, min(D.late, long / D.speed));
export const flightOf = (from, x, y) => timeOf(hypot(x - S.x - from[0], y * K - TALL - ((S.y + from[1]) * K - from[2])));
/* hitFoe 를 감쌈. 그동안 불리는 impact 는 wait 만큼 기다렸다가 그리고, on 이면 라이플에 맞은 것이라 옛 조각을 쉼 */
export const flight = { on: false, wait: 0 };
export function flying(wait, f) { flight.on = true; flight.wait = STAGES.rifle ? wait : 0; f(); flight.on = false; flight.wait = 0; }
/* 적의 몸에서 튀는 옛 조각의 old. 라이플에 맞은 것이면 이 단계도 대신함 */
export const oldBy = () => flight.on ? ['impact', 'rifle'] : 'impact';

/* ---------- 맞은 몸의 하얀 번쩍임 ---------- */
/* e.flash 는 피해가 든 순간부터 셈. 라이플에 맞으면 그림만 탄이 닿을 때로 늦춤. 앞서 맞은 번쩍임(own)은 그대로 이어지고, 부수는 한 발과 다른 공격은 바로 */
const FLASH = 0.09, held = new Map();
export function flare(e) {
  let p = held.get(e); if (flight.wait > 0 && e.hp > 0) { if (!p) held.set(e, p = { own: e.flash, coming: [] }); p.coming.push({ t: flight.wait }); } else if (p) p.own = FLASH;
  e.flash = FLASH;
}
/* 지금 하얗게 그릴지 */
export const white = e => { const p = STAGES.rifle && held.get(e); return p ? p.own > 0 : e.flash > 0; };
function flareStep(dt) {
  for (const [e, p] of held) { p.own = max(0, p.own - dt); keep(p.coming, o => { if ((o.t -= dt) > 1e-6) return true; p.own = FLASH; return false; }); if (!p.own && !p.coming.length) held.delete(e); }
}

/* b: 규칙이 놓은 빔, e: 맞은 적, rock: 벽이나 돌에 맞았는지 */
export function bolt(b, e, rock) {
  aside('rifle', () => {
    const dx = b.x2 - S.x, dy = b.y2 - S.y, far = hypot(dx, dy) || 1, c = dx / far, s = dy / far, X = b.x1, Y = b.y1 * K - b.z1, SX = b.x2 - S.cx, SY = b.y2 * K - TALL - S.cy;
    const wall = rock && SX > 0 && SX < W && SY > 0 && SY < VH, o = { b, e, c, s, n: ++count, t: 0, mx: b.x1 - S.x, my: b.y1 - S.y, X, Y, x: b.x2, y: b.y2, z: TALL, on: e ? e.hp > 0 ? 'plate' : 'dead' : wall ? 'rock' : 'air', a0: atan2(b.y2 * K - TALL - Y, b.x2 - X) };
    if (o.on === 'air') { /* 아무것도 맞지 않은 탄(화면 밖의 벽도)은 겨눈 자리의 땅에 꽂힘. 판정은 그대로 */
      const r = max(60, min(far, (S.mx + S.cx - S.x) * c + ((S.my + S.cy + TALL) / K - S.y) * s)); o.x = S.x + c * r; o.y = S.y + s * r; o.z = 0; o.on = grassy(o.x, o.y) ? 'grass' : 'stone';
    }
    o.EX = o.x; o.EY = o.y * K - o.z; o.a = atan2(o.EY - Y, o.EX - X); o.long = hypot(o.EX - X, o.EY - Y) || 1; o.last = o.on === 'dead' ? 0 : timeOf(o.long); /* 부수는 한 발은 폭발이 곧바로 터지므로 탄도 이미 닿아 있음 */
    shots.push(o);
  });
}
const since = o => o.t - o.last;

/* ---------- 탄이 닿아 튐 ---------- */
const STONE = [['#f0ead0', '#8d8a72'], ['#c9c3a4', '#6b695a'], ['#9c9880', '#55544a']], LEAF = ['#b9c46a', '#8f9c4c', '#5f6d34'], MOST = 260;
function strike(o) {
  o.done = true; const back = atan2(-o.s, -o.c), q = D.pop, many = n => max(2, round(n * q)), up = q ** 0.4, small = s => s > 4 ? s - (q < 1 ? 1 : 0) : s;
  const fly = (n, v0, v1, wide, u0, u1, f) => { for (let i = 0; i < many(n) && bits.length < MOST; i++) { const a = back + rnd(-wide, wide), v = rnd(v0, v1) * q ** 0.5; bits.push({ x: o.x, y: o.y, z: o.z, vx: cos(a) * v, vy: sin(a) * v, vz: rnd(u0, u1) * up, t: 0, foe: o.on === 'plate', ...f(i) }); } };
  if (o.on === 'rock' || o.on === 'stone') {
    const wall = o.on === 'rock'; fly(wall ? 12 : 8, 50, 210, 1.2, 70, 230, i => ({ k: 'chip', c: STONE[i % 3], s: small(i < 3 ? 6 : i < 7 ? 4 : 3), life: rnd(0.34, 0.64) }));
    for (let i = 0; i < many(3); i++) puff(o.x - o.c * 5, o.y - o.s * 5 + 1, o.z, -o.c * rnd(15, 45) + rnd(-20, 20), -o.s * 30, rnd(4, 14), rnd(5, 7.5), rnd(0.35, 0.5), 4); if (wall) pocks.push({ x: o.x, y: o.y, z: o.z, t: 0 });
  } else if (o.on === 'plate') { const P = FOES[o.e.kind].plate || FOES[o.e.kind].shot; fly(4, 60, 180, 1.3, 90, 190, i => ({ k: 'chip', c: [P[i % 2], '#3b3e4b'], s: small(i > 1 ? 3 : 5), life: rnd(0.34, 0.51) })); }
  else if (o.on === 'grass') { fly(18, 15, 110, PI, 110, 270, i => ({ k: 'leaf', c: LEAF[i % 3], p: rnd(0, 7), life: rnd(0.38, 0.72) })); for (let i = 0; i < many(8); i++) clod(o.x, o.y, rnd(-75, 75) * q, rnd(-60, 60) * q, rnd(90, 210) * up, false, i % 2 ? 3 : 4); press(RUT[1], o.x, o.y, 2.6); }
}

/* ---------- 흐름 ---------- */
export function rifleStep(dt) {
  flareStep(dt);
  aside('rifle', () => { for (const o of shots) { o.t += dt; if (!o.done && since(o) >= 0) strike(o); } });
  while (shots.length && shots[0].t > 0.6) shots.shift();
  keep(bits, p => {
    const leaf = p.k === 'leaf'; p.t += dt; p.vz -= (leaf ? 420 : 640) * dt; if (leaf) { const f = exp(-2.4 * dt); p.vx *= f; p.vy *= f; p.vz = max(-70, p.vz); }
    p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.z < 0) { p.z = 0; p.vz *= -0.35; p.vx *= 0.5; p.vy *= 0.5; } return p.t < p.life;
  });
  keep(pocks, p => (p.t += dt) < D.pock);
}
export function rifleReset() { held.clear(); shots.length = bits.length = pocks.length = 0; }
/* 탄이 꽂힌 둘레의 풀이 바깥으로 누웠다가 일어남: [눕힘, 밝기] */
export function rustle(q) {
  let b = 0; for (const o of shots) { const T = since(o); if (o.on !== 'grass' || T <= 0) continue; const dx = q.x - o.x, dy = q.y - o.y, d = hypot(dx, dy); if (d < 50) b += sign(dx || 1) * 11 * D.hit * min(1, T / 0.03) * exp(-max(0, T - 0.08) * 6) * (1 - d / 58); }
  return b ? [b, 0] : null;
}
/* 볼 자리에만 두는 작은 빛: 날아가는 동안은 총구에, 닿은 뒤에는 맞은 자리에 */
export function shineRifle(add) {
  for (const o of shots) { const v = since(o), gun = v <= 0, u = gun ? 1 - o.t / 0.08 : 1 - v / 0.11; if (u <= 0 || o.on === 'dead' && !gun) continue; const x = gun ? S.x + o.mx + o.c * 16 : o.x - o.c * 8, y = gun ? S.y + o.my + o.s * 16 : o.y - o.s * 8; add(x, y, 80, PALE, 0.5 * u, 22, S, 14); add(x + o.c * 12, y + o.s * 12, 80, PALE, 0.5 * u, 22, S); }
}

/* ---------- 그리기 ---------- */
const at = (o, s) => [o.X + cos(o.a) * s, o.Y + sin(o.a) * s], deep = (o, s) => o.b.y1 + (o.y - o.b.y1) * cl(s / o.long);
/* 길의 한 토막을 앞뒤가 가려지게 나눠 넣음 */
function pieces(list, o, s0, s1, f) { for (let s = max(0, s0); s < min(o.long, s1); s += 30) { const e = min(o.long, s1, s + 30), [X, Y] = at(o, s); if (X < S.cx - 40 || X > S.cx + W + 40 || Y < S.cy - 40 || Y > S.cy + H + 40) continue; list.push([deep(o, (s + e) / 2), () => f(s, e)]); } }
function thread(o, s0, s1, w, col) { const n = max(1, round(max(abs(cos(o.a)), abs(sin(o.a))) * (s1 - s0))); for (let i = 0; i < n; i++) { const [x, y] = at(o, s0 + (s1 - s0) * i / n); px(x - w / 2, y - w / 2, w, w, col); } }
export function listRifle(list) {
  if (!STAGES.rifle) return;
  for (const o of shots) {
    const t = o.t; if (t < 0.12) list.push([S.y + (o.s >= -0.2 ? 6 : -6), () => muzzle(o)]);
    const u = o.last ? cl((t + 0.012) / (o.last + 0.012)) : 1, tip = 20 + (o.long - 20) * u, tail = max(4, tip - 74);
    if (u < 1) { pieces(list, o, tail, tip, (s, e) => { for (let q = s; q < e; q++) { const v = cl((q - tail) / max(1, tip - tail)), w = v < 0.4 ? 1 : v < 0.72 || v > 0.97 ? 3 : 5, [x, y] = at(o, q); px(x - w / 2, y - w / 2, w, w, v < 0.4 ? B2 : B1); } }); pieces(list, o, tail + 26, tip - 2, (s, e) => thread(o, s, e, 3, W0)); }
    /* 지나온 길은 총구 쪽부터 끊어짐 */
    if (t < 0.24) for (let s = 26, i = 0; s < min(o.long - 8, tip - 30); s += 34, i++) { const v = (t - o.last * s / o.long) / (0.075 + 0.1 * s / o.long + hash(i, o.n) * 0.035); if (v < 0 || v > 1) continue; const l = (25 - 6 * hash(i, 3)) * (1 - v * v), q = s + 34 * v * 0.25; pieces(list, o, q, q + l, (a, e) => thread(o, a, e, v < 0.35 ? 2 : 1, v < 0.3 ? W1 : v < 0.65 ? B1 : B2)); }
    if (since(o) >= 0 && since(o) < 0.15 && o.on !== 'dead' && !(o.e && STAGES.impact)) list.push([o.y + 16, () => star(o)]);
  }
  for (const p of pocks) list.push([p.y + 0.5, () => { const x = p.x, y = p.y * K - p.z; if (p.t > D.pock - 0.4) g.globalAlpha = 0.5; px(x - 3, y - 3, 7, 6, '#d8d2b4'); px(x - 2, y - 2, 5, 4, '#4b4a42'); if (p.t < 0.22) px(x - 1, y - 1, 3, 2, p.t < 0.1 ? W0 : B1); g.globalAlpha = 1; }]);
  for (const p of bits) if (!(p.foe && STAGES.impact)) list.push([p.y + 1, () => { const x = p.x, y = p.y * K - p.z; if (p.k === 'leaf') { const f = floor(p.t * 14 + p.p) & 1; px(x, y, f ? 5 : 2, f ? 2 : 4, p.c); } else { px(x - p.s / 2, y - p.s / 2, p.s, p.s, p.c[0]); px(x - p.s / 2, y + p.s / 2 - 1, p.s, 1, p.c[1]); } }]);
}
/* 총구에서 앞으로 터지는 빛. 첫 순간이 가장 크고, 곧 앞쪽만 남아 끊어짐 */
function muzzle(o) {
  const t = o.t, X = S.x + o.mx, Y = (S.y + o.my) * K - o.b.z1, a = o.a0;
  if (t < 0.075) { const v = (t < 0.028 ? 1 : 1 - (t - 0.028) / 0.05 * 0.62) * D.gun; for (const [col, k, w] of [[B2, 1, 13], [B1, 0.86, 10], [W0, 0.72, 7]]) { spike(X, Y, a, 42 * v * k, w * v, col); for (const e of [-1, 1]) { spike(X, Y, a + e * 0.62, 25 * v * k, w * 0.62 * v, col); spike(X, Y, a + e * 1.75, 15 * v * k, w * 0.5 * v, col); } } disc(X, Y, 5 * v, W0); }
  if (t > 0.035) { const v = (t - 0.035) / 0.085; for (const e of [0.5, -0.5]) { const r = 22 + 26 * out3(v); dash(X + cos(a + e) * r, Y + sin(a + e) * r, a + e, 11 * (1 - v) + 1, 2, v < 0.5 ? B1 : B2); } }
}
/* 맞은 자리의 빛: 장갑은 옆으로 길게 미끄러지는 불똥, 풀은 위로 짧은 별, 돌은 굵은 별 */
const GLINT = [[1.25, 54], [-1.2, 44], [0.75, 32], [-0.7, 36], [0.1, 20]], STAR = { plate: [8, [0, 24], [1.57, 18], [-1.57, 18], [PI, 12]], grass: [5, [0, 20], [0.7, 12], [-0.7, 12]], rock: [6, [0, 20], [0.8, 15], [-0.8, 15], [1.5, 10], [-1.5, 10]] };
function star(o) {
  const t = since(o), u = t / 0.15, X = o.EX, Y = o.EY, back = o.a + PI, v = (t < 0.03 ? 1 : 1 - (t - 0.03) / 0.13) * D.hit, [w, ...rays] = STAR[o.on] || STAR.rock;
  if (o.on === 'plate') for (const [b, l] of GLINT) { const q = back + b + (hash(o.n, b * 9) - 0.5) * 0.3, r = 2 + (l * 0.45 + 22 * out3(u)) * D.hit, x = X + cos(q) * r, y = Y + sin(q) * r; dash(x, y, q, l * D.hit * (1 - u), 4, B1); dash(x, y, q, l * D.hit * 0.8 * (1 - u), 2, W0); }
  if (t < (w === 6 ? 0.07 : 0.05)) for (const [b, l] of rays) { const a = (o.on === 'grass' ? -PI / 2 : back) + b; spike(X, Y, a, l * v, w, B1); spike(X, Y, a, l * 0.75 * v, w === 8 ? 5 : w - 2, W0); }
}
/* 검사용: 지금 나온 탄, 조각, 벽의 자국의 수 */
export const volley = () => ({ shots: shots.length, bits: bits.length, pocks: pocks.length });
