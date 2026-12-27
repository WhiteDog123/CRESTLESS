/* 착지: 곧장 떨어져 무릎과 왼손으로 땅을 짚고 일어섬. 노을빛이 낮으로 바뀐 뒤 첫 적이 나옴 */
import { Hero } from '../art/knight.js';
import { CUT, RUT } from '../art/dirt.js';
import { A, buf, forge, steel } from '../art/hero.js';
import { build } from '../art/hero-model.js';
import { REST, lim, pose } from '../art/hero-poses.js';
import { CX, GY, KY, N, RGB, cl, mix, rad, smooth, snap } from '../art/sprite.js';
import { H, K, VH, W, Z, g } from '../core/config.js';
import { LAYERS, STEPS } from '../core/registry.js';
import { S } from '../core/state.js';
import { clod, crack, from, grassy, part, press, puff, rnd } from '../fx/ground.js';
import { restart } from '../play/waves.js';
import { stamp } from '../view/brush.js';
import { sky } from '../view/sky.js';
import { hold } from './arm.js';

const { PI, cos, floor, hypot, max, min, round, sin, sqrt } = Math, TAU = 2 * PI;
export const X0 = 1020, Y0 = 1000, HIT = 0.55, UP = HIT + 0.62, END = 2.15, DAY = HIT + 2.45; /* 닿음, 일어서기 시작, 조작을 받음, 낮이 됨 */
const HIGH = 700, YAW = 48, TURN = 14, CLEAR = 69.5; /* CLEAR: 내려앉는 자리에 구름 그늘이 없는 때 */

const FALL = pose(REST, { pel: [-6, 0, 0], tor: [-14, 0, 6], head: [-14, 0, 0], gun: [-50, 0, 150], jet: [-6, 6], wing: 0.18, blade: 0.6, R: lim([-20, 62, 0], [10, 50, 0], [8, 12, 0], [-52, 6, 0], [-50, 0, 0]), L: lim([10, 66, 0], [40, 40, 0], [62, 12, 0], [-34, 6, 0], [-46, 0, 0]) });
/* 세 점 착지: 오른 무릎, 왼발, 왼손 */
const KNEEL = hold(pose(REST, { pel: [-24, 0, 0], tor: [-54, 0, -16], head: [-8, 0, 0], gun: [34, 0, 158], jet: [-50, 24], wing: 0.85, blade: 0.6, R: lim([-50, 74, 0], [-40, 60, 0], [-14, 26, 0], [-84, 10, 0], [-150, 0, 0]), L: lim([0, 0, 0], [0, 0, 0], [98, 30, 0], [-4, 20, 0], [0, 0, -14]) }), 'L', [2, 22, -20], [1, -0.2, 0.3]);
/* [때, 자세, 바뀌는 시간, 튕김] */
const KEYS = [[HIT, KNEEL, 0.05, true], [HIT + 0.3, { ...KNEEL, wing: 1.05 }, 0.2], [UP, { ...KNEEL, wing: 0.2, head: [18, 0, 0] }, 0.22], [UP + 0.2, REST, 0.42]];
function poseAt(t) { let P = FALL; for (const [k, Q, d, hard] of KEYS) { if (t < k) break; P = mix(P, Q, hard ? snap((t - k) / d) : smooth((t - k) / d)); } return { ...P, yaw: P.yaw + YAW + TURN * smooth((t - UP - 0.2) / 0.42) }; }
const height = t => t < 0.27 ? 900 : t < HIT ? 430 * (1 - (t - 0.27) / (HIT - 0.27)) : 0;

/* ---------- 땅의 반응 ---------- */
/* 돌이 갈라짐: 금이 뻗고, 굵은 금은 도중에 갈라짐 */
function shatter(n, far) {
  const run = (a, px, py, L, w, d0) => { for (let d = 0; d < L; d += 5) { a += rnd(-0.34, 0.34); const nx = px + cos(a) * 5, ny = py + sin(a) * 5; crack(px, py, nx, ny, max(1, w * (1 - d / L)), 6, -1, -(d0 + d) / 1100); if (d0 === 0 && rnd(0, 1) < 0.13) run(a + (rnd(0, 1) < 0.5 ? 0.8 : -0.8), nx, ny, L * 0.35, w * 0.6, d + 0.1); px = nx; py = ny; } };
  for (let i = 0; i < n; i++) { const a = i / n * TAU + rnd(-0.22, 0.22); run(a, X0 + cos(a) * 6, Y0 + sin(a) * 6, far * rnd(0.55, 1), 4.4, 0); }
}
/* 바깥으로 퍼지는 먼지 고리 */
function skirt(n, v, r, size, life) { for (let i = 0; i < n; i++) { const a = i / n * TAU + rnd(-0.08, 0.08), q = v * rnd(0.82, 1.12); puff(X0 + cos(a) * r, Y0 + sin(a) * r, 0, cos(a) * q, sin(a) * q, rnd(4, 16), size * rnd(0.8, 1.2), life * rnd(0.8, 1.15), 3.1); } }
function slam() {
  S.shake = 9; S.stop = 0.07; shatter(11, 92); skirt(34, 330, 16, 12, 0.85); skirt(18, 150, 8, 9, 0.7);
  for (let i = 0; i < 26; i++) { const a = rnd(0, TAU), q = 190 * rnd(0.4, 1); clod(X0 + cos(a) * 8, Y0 + sin(a) * 8, cos(a) * q, sin(a) * q, 270 * rnd(0.5, 1), false, rnd(0, 1) < 0.3 ? 5 : floor(rnd(2, 4))); }
  for (let i = 0; i < 16; i++) { const a = rnd(0, TAU), r = 12 * sqrt(rnd(0, 1)), x = X0 + cos(a) * r, y = Y0 + sin(a) * r; press((grassy(x, y) ? RUT : CUT)[floor(rnd(0, 4))], x, y, 6); }
}
/* 풀이 바깥으로 눕는 고리 */
function bow(r, v) { const n = max(8, round(r / 5)); for (let i = 0; i < n; i++) { const a = i / n * TAU; part(v, cos(a), sin(a), X0 + cos(a) * r, Y0 + sin(a) * r); } }

/* ---------- 기사: 높이 뜬 만큼 몸은 위로, 그림자는 해의 반대쪽으로 ---------- */
const me = { t: 0, z: 900, old: 900 }, sheet = Object.assign(document.createElement('canvas'), { width: N, height: N });
const GLOW = 'LCFH', HOT = new Set([...GLOW].flatMap(k => RGB[k].map(c => c[0] << 16 | c[1] << 8 | c[2])));
function render() {
  const P = { ...poseAt(me.t), style: 3, wear: 0 }, parts = forge(build(P, S.t, true, null).parts), put = list => { buf.clear(); buf.add(list, CX, GY / KY, rad(P.yaw - 90)); return buf.finish(false); };
  /* 스스로 빛나는 곳(사벨, 눈, 추진기)만 따로 떠 둠. 노을빛에 물들지 않게 나중에 다시 얹음 */
  const m = put(parts.map(p => GLOW.includes(p.m) ? p : { ...p, m: 'D' }))[0], d = m.data;
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] && !HOT.has(d[i] << 16 | d[i + 1] << 8 | d[i + 2])) d[i + 3] = 0;
  sheet.getContext('2d').putImageData(m, 0, 0);
  const [body, shadow] = put(parts); Hero.art.getContext('2d').putImageData(body, 0, 0); Hero.ground.getContext('2d').putImageData(shadow, 0, 0);
  A.k = 'land'; A.cur = P; /* 조작을 받는 순간 이 자세에서 이어짐 */
}
function shadow() { if (me.z > HIGH) return; g.globalAlpha = 1 - 0.55 * cl(me.z / 420); stamp(Hero.ground, S.x + me.z * 0.5, S.y - me.z * 0.33); g.globalAlpha = 1; }
function body() {
  if (me.z > HIGH) return;
  if (me.t < HIT && me.old - me.z > 5) for (let i = 0; i < 9; i++) { /* 떨어지는 빛줄기 */
    const X = S.x + (i - 4) * 5.2, Y = S.y * K - me.z - 34, l = 60 + 90 * Math.abs(sin(i * 5.3 + 1)), w = i % 3 === 1 ? 3 : 2;
    for (let q = 14; q < l; q += 3) { g.fillStyle = q < l * 0.35 ? '#ffffff' : q < l * 0.65 ? '#8fc8ff' : '#4a94f0'; g.globalAlpha = 0.85 * (1 - q / l); g.fillRect(round(X), round(Y - q), w, w + 1); }
  }
  g.globalAlpha = 1; stamp(Hero.art, S.x, S.y - me.z / K);
}

/* ---------- 노을에서 낮으로 ---------- */
const DUSK = [255, 160, 134];
function sunset() {
  const u = smooth((me.t - HIT - 0.45) / 2), n = 1 - u, own = me.t < END;
  if (n > 0) {
    g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = `rgb(${DUSK.map(v => round(v + (255 - v) * u)).join()})`; g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'screen'; g.fillStyle = `rgba(78,30,104,${0.34 * n})`; g.fillRect(0, 0, W, H);
    const k = g.createLinearGradient(0, 0, W, 0); k.addColorStop(0, `rgba(255,150,70,${0.34 * n})`); k.addColorStop(0.7, 'rgba(255,150,70,0)'); g.globalCompositeOperation = 'soft-light'; g.fillStyle = k; g.fillRect(0, 0, W, H); g.restore();
    if (me.z < HIGH) { g.save(); g.translate(-S.cx, -S.cy); g.globalAlpha = 0.45 * n; stamp(Hero.art, S.x, S.y - me.z / K); if (own) { g.globalAlpha = n * smooth((END - me.t) / 0.5); stamp(sheet, S.x, S.y - me.z / K); } g.restore(); }
  }
  const w = 1 - cl((me.t - 0.05) / 0.3); if (w > 0) { g.globalAlpha = w; g.fillStyle = '#f4f8ff'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; } /* 시작 화면에서 이어지는 번쩍임 */
}

/* ---------- 진행. 게임의 규칙과 층에 잠시 끼웠다가, 조작을 넘길 때와 낮이 될 때 차례로 뺌 ---------- */
const HIDE = ['hud', 'arrows']; let kept = null;
export const land = {
  get t() { return me.t; },
  begin() {
    restart(0); S.keys.clear(); Object.assign(S, { x: X0, y: Y0, fx: X0, fy: Y0, cx: X0 - W / 2, cy: Y0 * K - Z - VH / 2, lift: 0, hold: true }); sky.wind = CLEAR; Object.assign(me, { t: 0, z: 900, old: 900 }); steel.on = true;
    kept = { render: Hero.render, ground: LAYERS.ground.hero, depth: LAYERS.depth.hero, screen: Object.fromEntries(HIDE.map(k => [k, LAYERS.screen[k]])) };
    Hero.render = render; LAYERS.ground.hero = shadow; LAYERS.depth.hero = list => list.push([S.y, body]); for (const k of HIDE) LAYERS.screen[k] = () => {};
    /* 노을빛은 아래쪽 표시와 커서보다 먼저 칠함 */
    const rest = Object.entries(LAYERS.screen); for (const [k] of rest) delete LAYERS.screen[k]; LAYERS.screen.sunset = sunset; for (const [k, f] of rest) LAYERS.screen[k] = f;
    STEPS.land = dt => {
      const was = me.t, t = me.t += dt; me.old = me.z; me.z = height(t);
      if (kept) { Object.assign(S, { x: X0, y: Y0, fx: X0, fy: Y0, ox: 0, oy: 0, vx: 0, vy: 0, cx: X0 - W / 2, cy: Y0 * K - Z - VH / 2 }); from('skid'); if (was < HIT && t >= HIT) slam(); if (was < UP + 0.24 && t >= UP + 0.24) skirt(8, 70, 8, 5, 0.45); const u = t - HIT; if (u > 0 && u < 0.3) bow(40 + 620 * u, 1.1 * (1 - u / 0.3)); }
      if (t >= DAY) land.day();
    };
  },
  /* 섞기 방식만 미리 써 봄(ready.js) */
  warm() { const was = { ...me }; Object.assign(me, { t: 0.1, z: 430, old: 440 }); sunset(); shadow(); g.save(); g.translate(-S.cx, -S.cy); body(); g.restore(); Object.assign(me, was); },
  /* 조작을 넘김. 아래쪽 표시는 밑에서 올라옴 */
  give() {
    if (!kept) return; Hero.render = kept.render; LAYERS.ground.hero = kept.ground; LAYERS.depth.hero = kept.depth; Object.assign(LAYERS.screen, kept.screen);
    const hud = kept.screen.hud; if (hud) LAYERS.screen.hud = () => { const u = smooth((me.t - END) / 0.3); if (u >= 1) LAYERS.screen.hud = hud; g.save(); g.translate(0, round((H - VH) * (1 - u))); hud(); g.restore(); };
    kept = null; me.z = 0;
  },
  /* 낮이 되어 첫 웨이브가 시작됨 */
  day() { S.hold = false; delete STEPS.land; delete LAYERS.screen.sunset; },
  /* 도중에 그만둠(웨이브 고르는 단추) */
  drop() { me.t = DAY; land.give(); land.day(); },
};
