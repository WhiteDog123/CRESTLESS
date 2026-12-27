/* 적이 터지는 순간. 보통 적은 빛의 고리와 불꼬리를 끄는 장갑 조각, 보스의 최후는 한순간의 정적 뒤에 불꽃과 연기
   규칙과 S 의 값은 건드리지 않고 그림만 대신함. 수치는 data/look.js */
import { Fire, FIRE_END, ORANGE } from '../art/fire.js';
import { CUT, RUT } from '../art/dirt.js';
import { pane } from '../art/shapes.js';
import { DATA, H, K, W, g } from '../core/config.js';
import { FOES } from '../core/registry.js';
import { STAGES } from '../core/stages.js';
import { ROCKS, S, gap } from '../core/state.js';
import { bang } from './bang.js';
import { cl, disc, hoop, out3, pic, streak } from './dots.js';
import { clod, from, grassy, luck, press, puff, rnd } from './ground.js';
const { sin, cos, hypot, max, min, floor, round, abs, exp, PI } = Math, TURN = PI * 2, D = DATA.look.blast;

const START = 0.02, BIG = 2.1, list = [], quakes = [], views = new WeakMap(); let count = 0, fire = null;
/* 불길의 색. 새 적이 적어 두지 않았으면 주황 */
const blaze = o => FOES[o.w.kind].blaze || ORANGE;
const flames = () => fire = fire || Fire(ORANGE, BIG, 1);
/* 잔해 w가 터짐. 보스(heavy)만 정적을 가짐 */
export function boom(w, size) {
  if (views.has(w)) return; bang(w); from('blast');
  const big = !!FOES[w.kind].heavy, o = { w, big, x: w.x, y: w.y, size: big ? BIG : size > 1.17 ? 1.35 : 1, t: START, hold: big ? D.hold : 0, n: ++count, fresh: true, shake: 0, needles: [], paths: new Map(), view: null };
  for (let i = 0; i < 11 + 5 * o.size; i++) { const a = rnd(0, TURN), up = rnd(-0.05, 1.1); o.needles.push({ x: cos(a) * cos(up), y: sin(a) * cos(up), z: sin(up), v: rnd(0.6, 1.25), l: rnd(0.14, 0.24) }); }
  views.set(w, o); list.push(o); if (!big) burst(o);
}
/* 땅이 받는 것: 울림, 먼지, 흙, 파인 자국 */
function burst(o) {
  from('blast'); const s = o.size, n = round((o.big ? D.dust * 0.55 : D.dust) * s); quakes.push({ x: o.x, y: o.y, t: 0, power: min(1.6, s) });
  for (let i = 0; i < n; i++) { const a = (i + luck()) / n * TURN, v = rnd(150, 230) * s ** 0.6; puff(o.x + cos(a) * 14 * s, o.y + sin(a) * 14 * s, 0, cos(a) * v, sin(a) * v, rnd(3, 12), rnd(4.5, 8) * s ** 0.5, rnd(0.4, 0.75), 4.4); }
  for (let i = 0; i < D.dirt * s; i++) { const a = rnd(0, TURN), v = rnd(60, 190); clod(o.x, o.y, cos(a) * v, sin(a) * v, rnd(120, 280), false, floor(rnd(2, 4))); }
  for (let i = 0; i < D.dig * s * s; i++) { const a = rnd(0, TURN), q = rnd(0, 26 * s) * luck() ** 0.35, x = o.x + cos(a) * q, y = o.y + sin(a) * q; press((grassy(x, y) ? RUT : CUT)[i % 4], x, y, D.life); }
}
/* 날아가는 조각 하나 */
export function fly(p, dt) {
  const k = p.slow ? 0.45 : 1, o = { x: p.x + p.vx * dt, y: p.y + p.vy * dt };
  if (ROCKS.some(b => gap(b, o.x, o.y) < 4)) { p.vx *= -0.4; p.vy *= -0.4; } else { p.x = o.x; p.y = o.y; }
  p.z += p.vz * dt * k; p.r += p.vr * dt; p.vz -= 620 * dt * k * k;
  if (p.z < p.low) { p.z = p.low; p.vz = Math.abs(p.vz) > 60 ? Math.abs(p.vz) * 0.35 : 0; const f = Math.abs(p.vz) ? 0.6 : Math.exp(-14 * dt); p.vx *= f; p.vy *= f; p.vr *= f; }
}
/* 조각이 지나온 자리. 프레임 수와 상관없이 1/60초마다 하나씩, 0.15초 앞까지 */
const GAP = 1 / 60, TAIL = 9;
function trail(o) {
  for (const p of o.w.bits) {
    let a = o.paths.get(p); if (!a) o.paths.set(p, a = []);
    const at = [p.x, p.y * K - p.z, o.t]; if (a.length > 1 && a[0][2] - a[1][2] < GAP * 0.9) a[0] = at; else a.unshift(at); /* 맨 앞은 늘 지금 자리 */
    while (a.length > 2 && o.t - a[a.length - 1][2] > (TAIL - 0.5) * GAP) a.pop();
  }
}
export function blastStep(dt) {
  for (const o of list) {
    if (o.fresh) { o.fresh = false; o.shake = S.shake; if (o.big) o.view = o.w.bits.map(p => ({ ...p })); continue; } /* view: 정적 동안 멈춰 있다가 늦게 날아가는, 보여 주기만 하는 조각 */
    const was = o.t; o.t += dt;
    if (o.big) { if (was >= o.hold) for (const p of o.view) fly(p, dt); else if (o.t >= o.hold) burst(o); }
    else if (o.t < 0.7) trail(o);
  }
  for (const o of quakes) o.t += dt;
  while (list.length && list[0].t > 1.6) list.shift(); while (quakes.length && quakes[0].t > 0.9) quakes.shift();
}
export function blastReset() { list.length = quakes.length = 0; }
export const warmBlast = () => { const f = flames(); for (let i = 0; i < f.count; i++) f.frame(i); return f; };

/* ---------- 원래 그림이 비켜 주는 곳 ---------- */
export const blastOf = w => STAGES.blast ? views.get(w) : null;
export const bitsOf = w => { const o = blastOf(w); return o && o.view || w.bits; };
/* 정적: 흰 화면도 흔들림도 없음. 흔들림은 터질 때로 미룸 */
const last = () => STAGES.blast && list.find(o => o.big);
export const silent = () => { const o = last(); return !!o && o.t > START && o.t < o.hold; };
export function shakeOf(v) { const o = last(); return !o || o.t <= START ? v : o.t < o.hold ? 0 : max(v, o.shake - 30 * (o.t - o.hold)); }

/* ---------- 그리기 ---------- */
const seen = o => o.x > S.cx - 220 && o.x < S.cx + W + 220 && o.y * K > S.cy - 160 && o.y * K < S.cy + H + 220;
export function drawHoops() {
  if (STAGES.blast) for (const o of list) {
    const u = o.t / 0.34; if (o.big || u > 1 || !seen(o)) continue;
    const C = blaze(o), r = D.ring * o.size ** 0.8 * out3(u), gap = cl((u - 0.3) / 0.7) * 0.8, y = o.y * K - 3;
    hoop(o.x, y, r * 0.86, 6 * (1 - u) + 1, C[4], gap + 0.12, o.n); hoop(o.x, y, r * 0.94, 5 * (1 - u) + 1, C[2], gap, o.n); hoop(o.x, y, r, 4 * (1 - u) + 1, C[0], gap, o.n);
  }
}
export function listBlast(to) {
  if (STAGES.blast) for (const o of list) if (seen(o)) to.push(o.big ? [o.y + (o.t < o.hold ? 26 : 8), () => o.t < o.hold ? drawHush(o) : drawFire(o)] : [o.y + 26, () => drawSparks(o)]);
}
/* 조각의 불꼬리, 사방으로 뻗는 바늘, 한가운데의 십자 */
function drawSparks(o) {
  const C = blaze(o), s = o.size, far = D.needle * s ** 0.8, X = o.x, Y = o.y * K - 18 * s, t = o.t;
  if (t < 0.75) for (const q of o.paths.values()) if (q.length > 2) for (let j = q.length - 1; j > 0; j--) { const i = round((t - q[j][2]) / GAP); if (i > round(TAIL * (1 - t / 0.75))) continue; const w = max(1, 4 - i * 0.4); streak(q[j][0], q[j][1], q[j - 1][0], q[j - 1][1], w, w, [C[min(5, 1 + floor(i / 2 + t * 4))]]); }
  for (const q of o.needles) { const u = t / q.l; if (u > 1) continue; const a = out3(u) * far * q.v, b = out3(u * 0.72 - 0.05) * far * q.v * u; streak(X + q.x * b, Y + (q.y * K - q.z) * b, X + q.x * a, Y + (q.y * K - q.z) * a, 1, 3.4 * (1 - u) + 1, [C[3], C[2], C[1], C[0]]); }
  if (t < 0.13) {
    const u = t / 0.13, L = 96 * s ** 0.8 * (1 - u * 0.55), w = 9 * s ** 0.6 * (1 - u) + 1;
    for (const [dx, dy, l] of [[1, 0, 1], [-1, 0, 1], [0, -1, 0.72], [0, 1, 0.34]]) { streak(X, Y, X + dx * L * l, Y + dy * L * l, w + 3, 1, [C[2]]); streak(X, Y, X + dx * L * l * 0.86, Y + dy * L * l * 0.86, w, 1, [C[0]]); }
    disc(X, Y, 21 * s * (1 - u * u), C[2]); disc(X, Y, 17 * s * (1 - u), C[0]);
  }
}
const white = p => { if (!p.white) { p.white = pane(p.w, p.h); const x = p.white.getContext('2d'); x.drawImage(p.img, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#ffffff'; x.fillRect(0, 0, p.w, p.h); } return p.white; };
/* 정적: 검은 원 안에 모습만 하얗게 남음 */
function drawHush(o) {
  const C = blaze(o), s = o.size, X = round(o.x), Y = round(o.y * K - 22 * s), u = o.t / o.hold, r = 38 * s * (u < 0.3 ? out3(u / 0.3) : 1 - 0.86 * cl((u - 0.72) / 0.28) ** 2);
  disc(X, Y, r + 2, C[1]); disc(X, Y, r, '#121018');
  g.save(); g.beginPath(); g.arc(X, Y, max(1, r - 1), 0, 7); g.clip(); for (const p of bitsOf(o.w)) pic(white(p), p.x - p.w / 2, p.y * K - p.z - p.h / 2); g.restore();
  for (const q of o.needles) { const a = (1 - u) * 64 * q.v * s + r, b = a + 18 * s * (1 - u); streak(X + q.x * a, Y + (q.y * K - q.z) * a, X + q.x * b, Y + (q.y * K - q.z) * b, 2, 1, [C[1], C[3]]); }
}
function drawFire(o) { const t = o.t - o.hold + 0.04; if (t > FIRE_END) return; const f = flames(); g.globalAlpha = t > 0.85 ? 0.85 : 1; pic(f.at(t), o.x - f.w / 2, o.y * K - f.h + f.foot); g.globalAlpha = 1; }

/* ---------- 둘레가 받는 것 ---------- */
export function shineBlast(add) {
  for (const o of list) {
    const a = o.t - o.hold, big = o.big ? 1.75 : o.size ** 0.6; if (a < 0) continue;
    const fade = o.big ? exp(-a * 2.2) * (a > 0.1 ? 0.92 + 0.08 * sin(o.t * 60 + o.n) : 1) : exp(-a * 9), hot = FOES[o.w.kind].flash || [255, 128, 58];
    add(o.x, o.y, (170 + 110 * min(1, a * 9)) * big, a < 0.05 ? [255, 232, 208] : hot, (o.big ? 0.72 : 0.8) * fade, 30, o);
  }
}
/* 울림이 둥글게 퍼지며 풀을 튕김: [눕힘, 밝기, 들림] */
const SPEED = 300, REACH = 175;
export function shiver(q) {
  if (!quakes.length) return null; let bend = 0, light = 0, up = 0;
  for (const o of quakes) { const dx = q.x - o.x, dy = q.y - o.y; if (abs(dx) > REACH || abs(dy) > REACH) continue; const d = hypot(dx, dy), a = o.t - d / SPEED; if (d > REACH || a < 0 || a > 0.3) continue; const k = o.power * (1 - d / REACH) * sin(a / 0.3 * PI); bend += dx / (d || 1) * 10 * k; light = max(light, k * 0.27); up = max(up, 6 * k); }
  return bend || light ? [bend, light, round(up)] : null;
}
