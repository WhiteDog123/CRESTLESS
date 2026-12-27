/* 대시(dash 단계): 웅크림, 창, 활짝 편 날개의 세 장면이 또렷이 남았다가 기사에게 빨려 가고, 박찬 땅과 닿은 땅에서만 흙이 튀며 풀이 누움. 자세는 art/dash.js
   규칙과 S 의 값은 건드리지 않음. 수치는 data/look.js 의 dash */
import { CUT, LIP, RUT } from '../art/dirt.js';
import { dash } from '../art/dash.js';
import { Hero } from '../art/knight.js';
import { hash, pane } from '../art/shapes.js';
import { DATA, K, g } from '../core/config.js';
import { STAGES } from '../core/stages.js';
import { S } from '../core/state.js';
import { clod, from, grassy, press, puff, rnd } from './ground.js';
const { sin, cos, hypot, atan2, max, min, abs, round, sign, exp, PI } = Math, D = DATA.look.dash, N = Hero.N, cl = v => max(0, min(1, v));

/* 대시마다 { x0, y0 떠난 자리, x, y 지금(또는 도착한 자리), shots 남기는 장면, blows 풀이 눕는 자리, 그리고 art/dash.js 의 run } */
let run = null, wasX = S.x, wasY = S.y; const runs = [];
const pool = Array.from({ length: 9 }, () => pane(N, N)); let slot = 0; /* 대시 셋의 세 장면 */

export function dashStep(dt) {
  const on = S.dash > 0;
  if (on && (!run || run.over >= 0)) {
    run = dash.run = { x0: wasX, y0: wasY, x: S.x, y: S.y, c: S.dx, s: S.dy, t: 0, over: -1, long: S.dashLen, at: S.t - dt, shots: [], blows: [] };
    runs.push(run); if (runs.length > 3) runs.shift(); leave(run);
  }
  for (const r of runs) for (const q of [...r.shots, ...r.blows]) q.t += dt;
  if (run) {
    const was = run.t; run.t += dt;
    if (run.over < 0) { /* 느린 화면에서도 같은 자리에 남도록, 지나온 길 위의 그때 그 자리를 찾음 */
      for (let i = run.shots.length; i < 3 && (!i || run.t / run.long >= D.shots[i]); i++) { const u = cl((D.shots[i] * run.long - was) / dt); run.shots.push(i ? { x: run.x + (S.x - run.x) * u, y: run.y + (S.y - run.y) * u, t: 0, pic: null } : { x: run.x0, y: run.y0, t: 0, pic: null }); }
      run.x = S.x; run.y = S.y; if (!on) { run.over = 0; if (!S.boost && !S.scene) land(run); }
    } else run.over += dt;
  }
  while (runs.length && runs[0] !== run && runs[0].shots.every(q => q.t > 1.6)) runs.shift();
  wasX = S.x; wasY = S.y;
}
export function dashReset() { run = dash.run = null; runs.length = 0; wasX = S.x; wasY = S.y; }

/* ---------- 땅 ---------- */
/* 박찬 땅은 뒤로 부채처럼 파임 */
function leave(r) {
  from('dash'); const { c, s, x0: x, y0: y } = r, k = D.leave, back = atan2(-s, -c), grass = grassy(x, y);
  for (let i = 0; i < 64 * k; i++) { const q = rnd(0, 1), f = 8 - q * 72, e = rnd(-1, 1) * (9 + q * 30); press((grass ? i % 3 ? RUT : LIP : CUT)[i % 4], x + c * f - s * e, y + s * f + c * e, D.life); }
  for (let i = 0; i < 46 * k; i++) { const a = back + rnd(-0.75, 0.75), v = rnd(110, 400); clod(x - c * 6, y - s * 6, cos(a) * v, sin(a) * v, rnd(90, 270), false, i % 4 ? 3 : 6); }
  for (let i = 0; i < 13 * k; i++) { const a = back + rnd(-0.8, 0.8), v = rnd(110, 260); puff(x - c * 8, y - s * 8, 0, cos(a) * v, sin(a) * v, rnd(8, 60), rnd(7, 13), rnd(0.4, 0.7), 3.4); }
  r.blows.push({ x, y, c, s, t: 0, end: false, k: 1 });
}
/* 닿은 땅은 발 앞에 활처럼 밀려 쌓이고 두 발이 짧게 긁음 */
function land(r) {
  from('dash'); const { c, s, x, y } = r, k = D.land * (S.moving ? 0.55 : 1), way = atan2(s, c), life = D.life * 1.1, scar = (X, Y, pics) => press((grassy(X, Y) ? pics : CUT)[scar.i % 4], X, Y, life);
  for (let i = scar.i = 0; i < 84 * k; scar.i = ++i) { const a = rnd(-1.15, 1.15), q = 20 + 20 * cos(a) + rnd(-7, 6); scar(x + cos(way + a) * q, y + sin(way + a) * q, i % 3 ? LIP : RUT); }
  for (const w of [-7, 7]) for (let i = scar.i = 0; i < 13; scar.i = ++i) { const q = 16 - i * 3.4; scar(x + c * q - s * w, y + s * q + c * w, RUT); }
  for (let i = 0; i < 40 * k; i++) { const a = way + rnd(-0.8, 0.8), v = rnd(90, 330); clod(x + c * 16, y + s * 16, cos(a) * v, sin(a) * v, rnd(60, 210), false, i % 3 ? 3 : 6); }
  for (let i = 0; i < 10 * k; i++) { const a = way + rnd(-0.9, 0.9), v = rnd(130, 270); puff(x + c * 20, y + s * 20, 0, cos(a) * v, sin(a) * v, rnd(3, 16), rnd(6, 10.5), rnd(0.35, 0.6), 3.6); }
  r.blows.push({ x, y, c, s, t: 0, end: true, k });
}
/* 풀 한 포기의 [눕힘, 밝기]. 떠난 자리는 둘레로, 닿은 자리는 앞쪽으로만 */
export function dashWind(q) {
  let bend = 0, glow = 0;
  for (const r of runs) for (const b of r.blows) {
    const R = b.end ? 74 : 84, dx = q.x - b.x, dy = q.y - b.y; if (b.t >= 1.3 || dx > R || dx < -R || dy > R || dy < -R) continue; /* 먼 풀은 셈하지 않음 */
    const d = hypot(dx, dy), f = (dx * b.c + dy * b.s) / (d || 1), a = b.t - d / 620; if (d > R || a < 0 || b.end && f < 0.1) continue;
    const v = min(1, a / 0.04) * exp(-max(0, a - 0.3) * 4.2) * (1 - d / R) ** 0.45 * (b.end ? f * b.k : 1);
    bend += sign(b.end ? b.c || dx || 1 : dx || 1) * D.grass * v; glow += 0.55 * v * (a < 0.18 ? 1 : 0.5);
  }
  return abs(bend) > 0.2 ? [bend, min(0.6, glow)] : null;
}

/* ---------- 남는 세 장면 ---------- */
/* 밝기를 네 단계의 파랑으로 바꿔 몸의 면이 그대로 읽힘. 떠난 자리일수록 어두움 */
const TONES = [[[13, 26, 66], [27, 62, 138], [52, 108, 206], [112, 172, 245]], [[17, 36, 88], [38, 84, 176], [78, 146, 238], [158, 208, 255]], [[24, 50, 116], [58, 114, 214], [120, 184, 255], [214, 238, 255]]];
const tmp = pane(N, N), tx = tmp.getContext('2d', { willReadFrequently: true });
function print(i) {
  tx.globalCompositeOperation = 'copy'; tx.drawImage(Hero.art, 0, 0); const im = tx.getImageData(0, 0, N, N), d = im.data, T = TONES[i];
  for (let j = 0; j < d.length; j += 4) if (d[j + 3]) { const v = d[j] * 0.35 + d[j + 1] * 0.45 + d[j + 2] * 0.2, c = T[v < 42 ? 0 : v < 105 ? 1 : v < 185 ? 2 : 3]; d[j] = c[0]; d[j + 1] = c[1]; d[j + 2] = c[2]; }
  const o = pool[slot++ % pool.length]; o.getContext('2d').putImageData(im, 0, 0); return o;
}
/* 기사를 그린 바로 뒤에 부름. 막 남긴 장면에 지금 모습을 찍음 */
export function printDash() { if (STAGES.dash && run) run.shots.forEach((q, i) => { if (!q.pic) q.pic = print(i); }); }
export const warmDash = () => { print(0); };
/* 잠깐 또렷이 섰다가, 가로로 갈라져 기사 쪽으로 빨려 감 */
function drawShot(q, i, r) {
  const v = (q.t - D.hold) / D.gone, left = hypot(r.x - q.x, r.y - q.y) * 0.8, X = round(q.x - Hero.CX), Y = round(q.y * K - Hero.GY); if (v <= 0) { g.drawImage(q.pic, X, Y); return; }
  for (let y = 0; y < N; y += 2) { const n = hash(y, i + 3), go = v * v * left * (0.4 + 0.6 * n); if (n >= v * 1.15 - 0.1) g.drawImage(q.pic, 0, y, N, 2, round(X + r.c * go), round(Y + y + r.s * K * go), N, 2); }
}
export function listDash(list) {
  for (const r of runs) r.shots.forEach((q, i) => {
    if (!q.pic || q.t >= D.hold + D.gone || hypot(r.x - q.x, r.y - q.y) < 10) return; /* 벽에 막혀 제자리면 기사와 뭉치므로 남기지 않음 */
    let y = min(q.y, S.y) - 1; for (const b of S.shots) if (!b.mine && abs(b.x - q.x) < 70 && abs(b.y - q.y) < 150) y = min(y, b.y - 2); /* 적의 총알은 늘 앞에 */
    list.push([y + i * 0.1, () => drawShot(q, i, r)]);
  });
}
