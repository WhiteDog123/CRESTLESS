/* 사벨 3타. 칼날이 지나간 자리에 찢어지는 붓 자국이 남고, 풀이 잘려 날리다 서서히 자람. 땅의 금과 풀의 물결은 3타에만
   규칙과 S 의 값은 건드리지 않음. 칼날의 색은 art/hero.js 의 steel. 수치는 data/look.js */
import { around } from '../view/field.js';
import { KZ, at, deg, rad, rot } from '../art/sprite.js';
import { build } from '../art/hero-model.js';
import { slashAt } from '../art/hero-poses.js';
import { WINDUP, reachOf, striking, sweepAt } from '../art/strike.js';
import { noise, pane } from '../art/shapes.js';
import { DATA, K, g } from '../core/config.js';
import { STAGES, deep } from '../core/stages.js';
import { Ruin, S } from '../core/state.js';
import { snapTo } from '../view/brush.js';
import { cl, px } from './dots.js';
import { clod, crack, from, luck, puff, rnd, toneOf } from './ground.js';
const { sin, cos, hypot, max, min, floor, ceil, round, abs, atan2, exp, PI } = Math, TURN = PI * 2, D = DATA.look.saber;
const wrap = a => a - round(a / TURN) * TURN;

/* ---------- 궤적: 칼날의 뿌리와 끝을 정해진 간격마다 적음. 프레임 수와 상관없이 같은 자리 ---------- */
const GAP = [0.004, 0.004, 0.006], LIFE = [0.12, 0.15, 0.2], path = []; let swing = null, count = 0, done = 0, run = 0, scar = null, blown = false, tip = null, fine = false;
function blade(w, t) {
  const jump = striking(S, w), Q = jump ? { ...sweepAt(w.i, t, w.d.t), arm: reachOf(w.i, t, w.d.t) } : slashAt(w.i, t, w.d.t), m = build(Q, S.t, true, null), yaw = rad(Q.yaw + deg(w.a) - 90), L = (22 + 16 * Q.blade) * (jump ? Q.arm[1] : 1), fin = m.parts[0].fin;
  return [4, 4 + L].flatMap(y => { const v = fin(at({ o: m.hand, r: Q.gun }, [0, y, 0])).map(q => q * 0.93), [X, Y] = rot(v[0], v[1], yaw); return [X, Y, v[2] * KZ]; });
}
const point = (w, t, last) => { const p = blade(w, t), more = last ? hypot(p[3] - last.p[3], p[4] - last.p[4]) : 0; return { id: count, i: w.i, p, t: w.t - t, life: LIFE[w.i], far: last ? last.far + more : 0, more }; };
function track(dt) {
  for (const o of path) o.t += dt; while (path.length && path[0].t > path[0].life) path.shift(); tip = null;
  const w = S.swing; if (!w) { swing = null; return; } if (w !== swing) { swing = w; count++; done = run = 0; scar = null; blown = false; fine = striking(S, w); /* 건너뛰는 짧은 동안에도 둥글게 */ if (fine && w.i === 2) done = round(WINDUP / 0.001); }
  const gap = fine ? 0.001 : GAP[w.i], most = w.i === 2 ? w.d.t * 0.72 : 0.19, end = min(w.t, most); let last = path[path.length - 1]; if (last && last.id !== count) last = null;
  for (; (done + 1) * gap <= end; done++) { const o = point(w, (done + 1) * gap, last); if (last && o.more < 0.6) { last.t = o.t; continue; } path.push(o); touch(last || o, o, w); last = o; }
  if (last && w.t < most && last.id === count) tip = point(w, w.t, last); /* 지금 칼날이 있는 자리까지 이어 그림 */
  if (w.i === 2 && !blown && w.t > w.d.t * 0.3) { blown = true; gusts.push({ x: S.x, y: S.y, t: 0 }); }
}

/* ---------- 풀: 칼날이 지나간 자리에서 짧아졌다가 서서히 자람. 3타는 땅에도 금이 감 ---------- */
const cuts = new Map(), clips = [], gusts = [], GREEN = ['#a7ad5c', '#8a9155', '#6d7541'].map(c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16))), CLIPS = 240;
let near = [], nearAt = -9;
function touch(a, b, w) {
  if (nearAt !== S.t) { nearAt = S.t; near = deep() ? around(S.x, S.y, 90) : Ruin.blades.filter(q => abs(q.x - S.x) < 90 && abs(q.y - S.y) < 90); }
  const a0 = atan2(a.p[4], a.p[3]), a1 = atan2(b.p[4], b.p[3]), d = wrap(a1 - a0), R = hypot(b.p[3], b.p[4]) * 1.16, way = d < 0 ? -1 : 1;
  for (const q of near) {
    const x = q.x - S.x, y = q.y - S.y, r = hypot(x, y); if (r > R || r < 18) continue; const e = way * wrap(atan2(y, x) - a0); if (e < -0.02 || e > abs(d) + 0.02) continue;
    const old = cuts.get(q); if (old && old.t < D.hold) continue; cuts.set(q, { t: 0 });
    for (let i = 0; i < D.clip && clips.length < CLIPS; i++) { const v = rnd(60, 150) * 1.35, o = rnd(0.1, 0.7); clips.push({ x: q.x + rnd(-3, 3), y: q.y, z: rnd(5, 10), vx: (-y / r * way + x / r * o) * v, vy: (x / r * way + y / r * o) * v, vz: rnd(50, 130) * 1.2, t: 0, life: rnd(0.5, 0.95), s: rnd(0, 6), c: i % 3 }); }
  }
  if (w.i !== 2) return;
  const was = run; run += abs(d) * R; if (floor(run / 5) === floor(was / 5)) return; if (b.t + w.d.t * 0.24 > w.t) { scar = null; return; }
  const wob = (noise(run / 9, 10) - 0.5) * 9, X = S.x + cos(a1) * (R + wob), Y = S.y + sin(a1) * (R + wob), last = scar; scar = [X, Y];
  if (last && noise(run / 14, 42) > 0.3) crack(last[0], last[1], X, Y, noise(run / 7, 9) * 2.7, D.crack);
  if (luck() < 0.55) clod(X, Y, (cos(a1) - sin(a1) * way) * rnd(20, 70), (sin(a1) + cos(a1) * way) * rnd(20, 70), rnd(60, 150), false, 2);
  if (luck() < 0.3) puff(X, Y, 0, cos(a1) * rnd(40, 90), sin(a1) * rnd(40, 90), rnd(2, 6), rnd(3, 5), rnd(0.3, 0.5), 3.4);
}
/* 잘린 풀의 높이(점). 자르지 않았으면 0 */
export const cutOf = q => { const o = STAGES.saber && cuts.size && cuts.get(q); return o ? round(4 + (Ruin.TH - 4) * cl((o.t - D.hold) / D.grow)) : 0; };
/* 3타의 바람에 풀이 바깥으로 눕는 물결: [눕힘, 밝기] */
export function gust(q) {
  let b = 0, l = 0;
  for (const o of gusts) { const dx = q.x - o.x, r = hypot(dx, q.y - o.y), s = o.t - (r - 30) / 330; if (r > 170 || r < 30 || s < 0 || s > 0.42) continue; const v = sin(s / 0.42 * PI) * (1 - r / 170 * 0.6); b += (dx >= 0 ? 1 : -1) * 8 * v; l += v * 0.35; }
  return b || l ? [b, l] : null;
}
export function saberStep(dt) {
  from('saber'); for (const o of gusts) o.t += dt; while (gusts.length && gusts[0].t > 0.75) gusts.shift();
  for (const [q, o] of cuts) if ((o.t += dt) > D.hold + D.grow) cuts.delete(q);
  const f = exp(-2.4 * dt); let n = 0;
  for (const p of clips) { p.t += dt; if (p.t > p.life) continue; p.vx *= f; p.vy *= f; p.vz = max(-46, p.vz - 330 * dt); p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.z < 0) p.z = p.vx = p.vy = 0; clips[n++] = p; } clips.length = n;
  track(dt);
}
/* 휘두르던 칼을 놓을 때: 궤적만 지움 */
export function saberDrop() { path.length = 0; swing = tip = null; }
export function saberReset() { path.length = clips.length = gusts.length = 0; cuts.clear(); swing = tip = null; }

/* ---------- 궤적을 도트로 찍음. 기사의 뒤쪽 반과 앞쪽 반을 따로 ---------- */
const PW = 300, PH = 240, OX = PW / 2, OY = 150, half = () => { const c = pane(PW, PH), x = c.getContext('2d'), im = new ImageData(PW, PH); return { c, x, im, px: new Uint32Array(im.data.buffer), on: false }; }, rear = half(), front = half();
const [W0, W1, B1, B2, B3, B4] = ['#ffffff', '#d8f0ff', '#8fc8ff', '#4a94f0', '#2a5cbe', '#1d3a80'].map(s => { const v = parseInt(s.slice(1), 16); return (255 << 24 | (v & 255) << 16 | (v >> 8 & 255) << 8 | v >> 16) >>> 0; }), HEAVY = [0.62, 0.85, 1.15], SINK = [2, 13, 7];
/* v: 칼날 뿌리 0, 끝 1. a: 지난 시간의 비율. far: 끝이 지나온 거리. 0이면 비워 둠 */
function ink(v, a, far, o, len) {
  const d = (1 - v) / max(0.02, (0.3 + 0.42 * HEAVY[o.i]) * (1 - a) ** 0.75); if (d > 1) return 0;
  const tear = noise(v * len / 3.2 + o.id * 7, far / 13); if (tear < a * 1.05 - 0.16 + d * 0.3) return 0; const hair = noise(v * len / 1.7 + o.id * 11, far / 26); if (hair < d * 0.62 - 0.12 + a * 0.3) return 0;
  const q = d * 0.8 + a * 0.75 + (hair - 0.5) * 0.35; return q < 0.3 ? W0 : q < 0.48 ? W1 : q < 0.7 ? B1 : q < 0.95 ? B2 : q < 1.2 ? B3 : B4;
}
function trace() {
  for (const h of [rear, front]) { if (h.on) h.px.fill(0); h.on = false; }
  const all = tip ? [...path, tip] : path;
  for (let n = 1; n < all.length; n++) {
    const A = all[n - 1], B = all[n]; if (A.id !== B.id || A.t >= A.life) continue; const p = A.p, q = B.p, sa = SINK[A.i] * A.t / A.life, sb = SINK[B.i] * B.t / B.life, to = q[4] < 0 ? rear : front; to.on = true; /* 2타는 아래에서 되돌려 올라오게, 3타는 감기게 */
    const len = hypot(q[3] - q[0], (q[4] - q[1]) * K - (q[5] - q[2])), nu = max(1, ceil(hypot(q[3] - p[3], (q[4] - p[4]) * K - q[5] + p[5]) * 1.35)), nv = max(1, ceil(len * 1.35));
    for (let i = 0; i < nu; i++) {
      const u = (i + 1) / nu, a = (A.t + (B.t - A.t) * u) / B.life; if (a >= 1) continue; const far = A.far + (B.far - A.far) * u, s = sa + (sb - sa) * u, L = k => p[k] + (q[k] - p[k]) * u, x0 = L(0), y0 = L(1) * K - L(2) + s, x1 = L(3) - x0, y1 = L(4) * K - L(5) + s - y0;
      for (let j = 0; j <= nv; j++) { const v = j / nv, c = ink(v, a, far, B, len); if (!c) continue; const X = floor(x0 + x1 * v + OX), Y = floor(y0 + y1 * v + OY); if (X >= 0 && Y >= 0 && X < PW && Y < PH) to.px[Y * PW + X] = c; }
    }
  }
  for (const h of [rear, front]) if (h.on) h.x.putImageData(h.im, 0, 0);
}
export function listSaber(list) {
  if (!STAGES.saber) return; if (path.length > 1 || rear.on || front.on) trace();
  for (const [h, z] of [[rear, -0.5], [front, 0.5]]) if (h.on) list.push([S.y + z, () => g.drawImage(h.c, snapTo(S.x) - OX, snapTo(S.y * K) - OY)]);
  for (const p of clips) list.push([p.y, () => drawClip(p)]);
}
function drawClip(p) {
  const k = toneOf(p.x, p.y), c = GREEN[p.c].map((v, i) => min(255, v * k[i] * (i < 2 ? 1.15 : 1)) | 0), f = floor(p.s + p.t * 14) & 3, X = round(p.x), Y = round(p.y * K - p.z), col = `rgb(${c.join()})`;
  if (f === 0) px(X, Y, 4, 1, col); else if (f === 2) px(X, Y - 1, 1, 4, col); else { px(X, Y, 2, 1, col); px(X + (f === 1 ? 2 : -2), Y + 1, 2, 1, col); }
}
/* 칼날의 푸른 빛 */
export function shineSaber(add) { const o = tip || path[path.length - 1]; if (o && o.t < 0.05) add(S.x + o.p[3], S.y + o.p[4], [70, 85, 115][o.i], [150, 200, 255], [0.14, 0.18, 0.26][o.i], 24, S); }
