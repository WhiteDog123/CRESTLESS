/* 기사가 땅에 닿을 때: 부스트의 흙먼지와 골(boost), 발걸음(step), 미끄러지며 멈춤(skid). 수치는 data/look.js */
import { CRACK, CUT, FOOT, LIP, RUT, SWEPT } from '../art/dirt.js';
import { hash } from '../art/shapes.js';
import { DATA } from '../core/config.js';
import { diff } from '../core/space.js';
import { STAGES } from '../core/stages.js';
import { S, focus } from '../core/state.js';
import { beats, clod, ember, flow, from, grassy, luck, owed, part, press, puff, rnd, wipe } from './ground.js';
const { sin, cos, hypot, atan2, max, min, floor, round, sign, abs, PI } = Math, TURN = PI * 2, { boost: M, step: T, skid: D } = DATA.look;

/* ---------- 부스트 ---------- */
let lastX = S.x, lastY = S.y, was = false, ox = 1, oy = 0, trail = 0, owe = 0;
function kickOff(px, py) { /* 박차고 나감 */
  const grass = grassy(px, py); ox = S.dx; oy = S.dy;
  for (let i = 0; i < 16 * M.dig; i++) { const a = rnd(0, TURN), q = rnd(0, 13 + 5 * M.dig) * luck() ** 0.4; press((grass ? i % 3 ? RUT : LIP : CUT)[i % 4], px + cos(a) * q, py + sin(a) * q, M.life); }
  const n = round(9 * M.dust); for (let i = 0; i < n; i++) { const a = i / n * TURN, v = 160 * (1 - 0.55 * (cos(a) * S.dx + sin(a) * S.dy)); puff(px + cos(a) * 8, py + sin(a) * 8, 3, cos(a) * v, sin(a) * v, rnd(12, 46) * M.high, rnd(9, 15) * M.size, rnd(0.55, 0.95)); }
  for (let i = 0; i < 60 * M.dirt; i++) { const a = rnd(0, TURN), v = rnd(60, 190); clod(px, py, cos(a) * v - S.dx * 90, sin(a) * v - S.dy * 90, rnd(90, 220), i % 4 === 0); }
}
function rush(fast, px, py) {
  const mx = px - lastX, my = py - lastY, d = hypot(mx, my); lastX = px; lastY = py; from('boost');
  if (fast && !was) kickOff(px, py); was = fast; if (!fast || d < 0.5 || d > 60) return;
  const dx = mx / d, dy = my / d, turn = ox * dy - oy * dx, out = -sign(turn) * min(1, abs(turn) * 16), n = max(1, round(d / 3.6)); ox = dx; oy = dy; part(M.wave, dx, dy, px, py); /* out: 꺾을 때 흙이 튀는 바깥쪽 */
  for (let i = 0; i < n; i++) {
    const back = 6 + d * (1 - (i + 1) / n), x = px - dx * back, y = py - dy * back, grass = grassy(x, y); trail++;
    if (trail % 3 === 0) press(SWEPT[trail % 4], x + rnd(-8, 8), y + rnd(-8, 8), M.life * 0.8);
    for (const s of [-1, 1]) {
      const deep = sign(out) === s && abs(out) > 0.25, w = 7 + (deep ? 3 : 0) + sin(trail * 0.13 + s) * 1.6 + sin(trail * 0.045) * 1.5, X = x - dy * s * w + rnd(-1.5, 1.5), Y = y + dx * s * w + rnd(-1.5, 1.5); if (hash(floor(trail / 5), s + 4) > (deep ? 0.97 : 0.82)) continue;
      if (grass) { if (trail % 2) press(LIP[trail % 4], X - dy * s * 3, Y + dx * s * 3, M.life); press(RUT[(trail + s + 4) % 4], X, Y, M.life); if (deep) press(RUT[(trail + 1) % 4], X - dy * s * 5, Y + dx * s * 5, M.life); } else press(CUT[(trail + s + 4) % 4], X, Y, M.life);
      if (luck() < M.spark) ember(X + rnd(-2, 2), Y + rnd(-2, 2), rnd(1.3, 3.2));
    }
    if (luck() < M.dirt * (abs(out) > 0.3 ? 1.8 : 1)) { const s = out && luck() < 0.8 ? sign(out) : luck() < 0.5 ? 1 : -1, v = rnd(50, 130) * (1 + abs(out) * 0.9); clod(x - dy * s * 9, y + dx * s * 9, -dy * s * v - dx * 60, dx * s * v - dy * 60, rnd(80, 210), !grass || luck() < 0.2); }
  }
  for (owe += M.dust * (grassy(px, py) ? 1 : 0.55); owe > 1; owe--) { const s = rnd(-1, 1), v = s * 62 + out * 130, q = 12 + d * luck(); puff(px - dx * q - dy * s * 9, py - dy * q + dx * s * 9, rnd(2, 8), -dx * 60 - dy * v + S.vx * 0.12, -dy * 60 + dx * v + S.vy * 0.12, rnd(24, 150) * M.high * rnd(0.6, 1), rnd(8, 23) * M.size, rnd(0.8, 1.6) * (0.55 + 0.45 * M.high)); }
}
/* ---------- 발걸음: 힘이 실린 발(첫발, 급하게 꺾은 발, 멈추는 발)에만 먼지 고리 ---------- */
let count = 0;
function stomp(x, y, way, heavy, strong) {
  const c = cos(way), s = sin(way), n = round((strong ? T.hard : T.dirt) * heavy); count++; from('step');
  if (grassy(x, y)) press(FOOT[(round(way / TURN * 16) % 16 + 16) % 16], x, y, T.print); else press(CRACK[count % 6], x, y, T.crack);
  for (let i = 0; i < n; i++) { const a = way + PI + rnd(-1.4, 1.4), v = rnd(35, 125) * heavy; clod(x - c * 3, y - s * 3, cos(a) * v, sin(a) * v, rnd(90, 210) * heavy, false, i % 3 ? 2 : 3); }
  if (!strong) { for (let i = 0; i < 3; i++) puff(x, y, 0, rnd(-34, 34) - c * 24, rnd(-22, 22) - s * 24, rnd(3, 10), rnd(3.5, 5.5), rnd(0.25, 0.4), 4.5); return; }
  const spin = luck(); for (let i = 0; i < T.ring; i++) { const a = (i + spin) / T.ring * TURN, v = T.spread * rnd(0.85, 1.1); puff(x + cos(a) * 6, y + sin(a) * 6, 0, cos(a) * v, sin(a) * v, rnd(2, 8), T.size * rnd(0.8, 1.15), T.last * rnd(0.8, 1.15), 5.5); }
}
/* 걷는 자세(art/hero-poses.js)와 같은 박자: 두 걸음에 S.run이 늘어나는 거리 */
export const GAIT = { run: (11 + 27) * 0.93 / 0.31, ninja: (13 + 25) * 0.93 / 0.38, tread: 26 / 0.45 };
let last = null, mode = '', going = false, lastWay = 0;
function walk(fast) {
  const on = S.moving && hypot(S.vx, S.vy) >= 40 && !fast && !(S.slide > 0);
  if (!on) { if (going && !fast) stomp(S.x + cos(S.face) * 5 - sin(S.face) * 6, S.y + sin(S.face) * 5 + cos(S.face) * 6, S.face, 1.18, true); going = false; last = null; return; }
  const slow = S.weapon === 1 && (S.rmb || S.t - S.fireA < 0.6) || S.guard, m = slow ? 'tread' : S.weapon === 2 ? 'ninja' : 'run', way = atan2(S.vy, S.vx), n = floor(S.run / GAIT[m] * 2);
  if (last === null) lastWay = way;
  else if (mode === m && n !== last) {
    const strong = !going || abs(diff(way, lastWay)) > T.bend, foot = n % 2 ? -5 : 5, ahead = slow ? 9 : 10; lastWay = way; going = true;
    stomp(S.x + cos(way) * ahead - sin(way) * foot, S.y + sin(way) * ahead + cos(way) * foot, way, slow ? 0.72 : 1, strong && !slow);
  }
  last = n; mode = m;
}
/* ---------- 미끄러지며 멈춤: 두 발이 땅을 긁고, 먼지가 기사를 앞질러 감 ---------- */
const FEET = [[-3, 7, 1], [-27, -9, 0.6]]; /* 미끄러지는 자세의 두 발: 앞뒤, 좌우, 깊이 */
let sliding = false, sx = 0, sy = 0, sway = 0, line = 0, spill = 0, blow = 0;
function scrape(x, y, c, s) {
  line++;
  for (const [f, w, deep] of FEET) {
    const X = x + c * f - s * w, Y = y + s * f + c * w, n = hash(line, w + 20);
    if (!grassy(X, Y)) { if (hash(line >> 1, w + 20) < 0.35 + 0.6 * deep) press(CUT[(line + (w > 0 ? 1 : 0)) % 4], X + rnd(-1, 1), Y + rnd(-1, 1), D.life); continue; }
    if (n > 0.3 + 0.7 * deep) continue; press(RUT[line % 4], X, Y, D.life); press(RUT[(line + 2) % 4], X - s * 2.5, Y + c * 2.5, D.life);
    if (line % 2) for (const e of [-1, 1]) press(LIP[(line + e + 4) % 4], X - s * e * 5, Y + c * e * 5, D.life);
  }
}
function slide(dt, fast, px, py) {
  const on = S.slide > 0 && !fast, v = hypot(S.vx, S.vy); from('skid');
  if (on && !sliding) { sx = px; sy = py; sway = atan2(S.vy, S.vx); spill = blow = 0; }
  if (on && v > 30) sway = atan2(S.vy, S.vx);
  const c = cos(sway), s = sin(sway);
  if (on) {
    const mx = px - sx, my = py - sy, d = hypot(mx, my), n = max(1, round(d / 3)), X = px + c * 4, Y = py + s * 4; if (d > 0.4 && d < 60) for (let i = 1; i <= n; i++) scrape(sx + mx * i / n, sy + my * i / n, c, s); sx = px; sy = py;
    for (blow += dt * D.dust; blow > 1; blow--) { const w = rnd(-1, 1), q = (150 + v * 0.95) * (1 - 0.35 * abs(w)); puff(X - s * w * 13 + c * 6, Y + c * w * 13 + s * 6, rnd(0, 3), c * q - s * w * 85, s * q + c * w * 85, rnd(4, 20), rnd(6.5, 12) * D.size, rnd(0.6, 1.05) * D.size, 3); }
    for (spill += dt * D.dirt; spill > 1; spill--) { /* 긁혀 나온 흙이 발 앞 양옆으로 */
      const e = luck() < 0.5 ? 1 : -1, q = rnd(20, 75); clod(X - s * 7, Y + c * 7, c * v * 0.55 - s * e * q, s * v * 0.55 + c * e * q, rnd(60, 170), false, luck() < 0.3 ? 4 : 2);
      if (luck() < 0.35) puff(X - s * 7, Y + c * 7, 0, c * v * 0.4 - s * e * q, s * v * 0.4 + c * e * q, rnd(4, 14), rnd(4, 6.5), rnd(0.3, 0.5), 4);
    }
  } else if (sliding && !fast) { /* 멈춘 발 앞에 밀려 쌓인 흙 */
    const X = px + c * 6, Y = py + s * 6;
    if (grassy(X, Y)) for (let i = 0; i < 22; i++) { const w = rnd(-1, 1), q = 9 + 6 * (1 - w * w) + rnd(-2, 2); press((i % 3 ? LIP : RUT)[i % 4], X + c * q - s * w * 15, Y + s * q + c * w * 15, D.life); }
    for (let i = 0; i < 9; i++) { const a = sway + rnd(-0.7, 0.7); clod(X + c * 8, Y + s * 8, cos(a) * rnd(30, 95), sin(a) * rnd(30, 95), rnd(50, 120), false, i % 3 ? 2 : 4); }
  }
  sliding = on;
}
let wasX = S.x, wasY = S.y; /* 앞 프레임의 자리 */
const settle = () => { lastX = wasX = S.x; lastY = wasY = S.y; was = going = sliding = false; last = null; };
export function treadStep(dt) {
  flow(dt); if (S.scene || focus()) return settle(); /* 보스가 나오는 장면에서는 새로 내지 않음 */
  if (STAGES.dash && S.dash > 0) return settle(); /* 대시의 땅은 dash.js 가 냄. 부스트로 이어지면 켜진 자리에서 박차고 시작 */
  const fast = S.dash > 0 || S.boost;
  /* 1/60초마다 한 번씩. 느린 프레임은 지나온 길을 나눠 여러 번, 빠른 프레임은 몇 프레임에 한 번. 그래서 화면이 빨라도 느려도 양이 같음 */
  const mx = S.x - wasX, my = S.y - wasY; wasX = S.x; wasY = S.y;
  for (let left = beats; left-- > 0;) { const ago = (left + owed) / (dt * 60), px = S.x - mx * ago, py = S.y - my * ago, on = fast || left > 0 && was; rush(on, px, py); slide(1 / 60, on, px, py); }
  walk(fast);
}
export function treadReset() { wipe(); settle(); }
