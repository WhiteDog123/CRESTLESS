/* 부서진 벽의 그림(crumble 단계): 남은 돌로 벽을 다시 칠하고, 낮아진 만큼 땅의 그늘을 걷고, 흩어진 돌을 땅에 얹음. 무엇이 언제 부서지는지는 fx/crumble.js
   원래의 땅과 벽은 고치지 않고 위에 덧댄 판(patch)만 바꾸므로, 단계를 끄면 곧바로 처음의 모습. 부딪히는 자리(ROCKS)는 그대로
   낮의 빛 위에서만 보임: light 를 끄면 함께 꺼짐 */
import { mix, rgb } from '../art/sprite.js';
import { hash, oct, put } from '../art/shapes.js';
import { b } from '../art/sprite.js';
import { Raster, castInto } from '../art/raster.js';
import { DATA, H, K, W, g } from '../core/config.js';
import { STAGES, deep } from '../core/stages.js';
import { ROCKS, Ruin, S, gap } from '../core/state.js';
import { around } from './field.js';
import { DIM, FULL, INK, PH, PW, SHADE, faceColor, land, pane, rasterOf, shadows } from './land.js';
const { abs, ceil, cos, floor, hypot, max, min, round, sin, sqrt, PI } = Math, LONG = DATA.look.sky.long, SC = 0.93, UP = 0.8 * SC;

export const shown = () => STAGES.crumble && STAGES.light;
/* 벽마다: 돌마다 몇 번째 줄(s)의 몇 번째 단(j)인지. cut 줄마다 남은 단, pile 부서진 자리에 쌓인 돌, marks 맞은 자국 */
const MAP = DATA.map, KINDS = [...MAP.walls.map(o => ['wall', o.length]), ...MAP.columns.map(o => ['column', o.height]), ...MAP.logs.map(() => ['log', 0]), ...MAP.giants.map(() => ['giant', 0])];
export const RUINS = KINDS.map(([t, n], i) => {
  const q = Ruin.props[i], m = q.model, stones = [], tail = t === 'wall' ? 5 : t === 'column' ? 3 : 0, own = m.parts.slice(0, m.parts.length - tail); let s = -1; /* tail: 벽 밑에 처음부터 놓인 잔돌의 수 */
  if (t === 'wall') { for (const p of own) { const j = p.m === 'S' ? round((p.z - 8.5) / 17) : -1; if (j === 0) s++; stones.push({ p, s, j }); } for (let k = 0; k < n; k++) { const top = max(...stones.filter(o => o.s === k).map(o => o.j)); for (const o of stones) if (o.s === k && o.p.m === 'M') o.j = top; } }
  else if (t === 'column') own.forEach((p, k) => stones.push({ p, s: 0, j: k ? k <= n * 4 ? floor((k - 1) / 4) : n : -1 }));
  return fresh({ i, t, q, m, n, stones, rest: stones.length ? m.parts.slice(-tail) : m.parts, tall: q.tall, rock: q.own[0], stood: q.tall });
});
export function fresh(r) { return Object.assign(r, { hit: false, marks: [], cut: null, broken: false, pile: [], hurt: -9, notch: [], skin: null, skinFor: null, dug: null, area: null }); }

/* ---------- 벽의 그림 ---------- */
/* 지금 서 있는 돌. 맨 윗돌은 조금 어긋남 */
export function standing(r) {
  const out = []; for (const { p, s, j } of r.stones) { if (r.cut && j >= r.cut[s]) continue; const v = hash(s * 7 + j, r.i + 3) - 0.5, z = hash(s + 5, j * 3 + r.i) - 0.5; out.push(r.cut && j === r.cut[s] - 1 && r.t === 'wall' ? { ...p, y: p.y + v * 4, rz: p.rz + z * 14 } : p); }
  return [...out, ...r.rest, ...put(r.pile)];
}
/* 쓰러진 기둥과 거대 기계는 무너지지 않고 금만 감. 벽의 앞면(u 가로, z 높이)에 그어 기울기를 따름 */
const CRACK = [30, 29, 26], CHIP = [184, 176, 142], HOLE = [92, 88, 72];
function scratch(r, A, w, hh) {
  const R = rasterOf(w, hh), { m } = r, c = cos(m.yaw), s = sin(m.yaw), front = r.t === 'giant' ? 24 : 12;
  const dot = (u, z, col, a = 1) => { const X = round(m.gx + (u * c - front * s) * SC), Y = round(m.gy + (u * s + front * c) * SC * K - z * UP); if (X < 1 || Y < 1 || X >= w - 1 || Y >= hh - 1) return; const i = Y * w + X, f = R.faces[R.face[i]]; if (f && f.nz <= 0.7) for (let k = 0; k < 3; k++) A[i * 4 + k] = mix(A[i * 4 + k], col[k], a); };
  r.marks.forEach((k, n) => {
    const grown = r.marks.length - n, rays = 5 + min(2, grown), len = 15 + 11 * grown + k.power * 3, rad = 3 + k.power * 1.3;
    for (let q = 0; q < rays; q++) {
      let a = (q + hash(q, k.seed) * 0.7) / rays * 2 * PI, u = k.u, z = k.z, fork = null; const L = len * (0.55 + hash(q + 9, k.seed) * 0.75);
      for (let d = 0; d < L; d++) { a += (hash(d, q + k.seed) - 0.5) * (d % 5 ? 0.25 : 1.5); u += cos(a); z += sin(a); dot(u, z, CRACK, 0.92); if (d < L * 0.6) { dot(u + 1, z, CRACK, 0.85); dot(u + 1, z - 1.6, CHIP, 0.55); } if (d === floor(L * 0.45)) fork = [u, z, a + (hash(q, k.seed + 4) > 0.5 ? 0.9 : -0.9)]; }
      if (fork) { let [x, y, e] = fork; for (let d = 0; d < L * 0.45; d++) { e += (hash(d + 40, q + k.seed) - 0.5) * 0.5; x += cos(e); y += sin(e); dot(x, y, CRACK, 0.8); } }
    }
    for (let y = -7; y <= 7; y++) for (let x = -7; x <= 7; x++) { const e = hypot(x, y) + (hash(x + k.seed, y) - 0.5) * 2.2; if (e < rad) dot(k.u + x, k.z + y, y > rad * 0.15 ? CRACK : e > rad - 1.8 ? CHIP : HOLE, 0.95); }
  });
}
/* 부서진 벽의 [낮, 앞 등불, 뒤 등불]. 멀쩡하면 null */
export function skinOf(i) {
  const r = RUINS[i]; if (!r || !r.hit || !shown()) return null; const L = land(); if (r.skinFor !== L) { r.skinFor = L; r.skin = null; }
  return r.skin || (r.skin = L.make(i, r.parts = r.parts || standing(r), r.marks.length ? A => scratch(r, A, r.q.w, r.q.h) : null));
}

/* ---------- 땅에 흩어진 돌: 돌 다섯 가지를 열 방향으로. 햇볕과 그늘 ---------- */
const turnBy = (a, c) => ([x, y, z]) => { [y, z] = [y * cos(a) - z * sin(a), y * sin(a) + z * cos(a)]; return [x * cos(c) + z * sin(c), y, z * cos(c) - x * sin(c)]; };
let stones = null; export const SIZE = 48;
export function rockPics() {
  if (stones) return stones; const R = Raster(SIZE, SIZE), SHAPES = [[b('S', 0, 0, 0, 22, 23, 16, { tw: 0.96, td: 0.95 })], oct('S', 0, 0, 0, 13.5, 19), [b('S', 0, 0, 0, 14, 12, 11, { tw: 0.8, td: 0.8 })], [b('S', 0, 0, 0, 10, 9, 8, { tw: 0.75, td: 0.7 })], [b('S', 0, 0, 0, 7, 6, 5, { tw: 0.8 })]];
  return stones = SHAPES.map(parts => Array.from({ length: 10 }, (_, f) => [1, 0].map(sun => { R.clear(); R.add(put(parts, undefined, turnBy(f * 0.63, f * 0.41)), 24, 26 / K, f * 0.5); const im = R.finish(q => faceColor(q, sun), { ink: INK, dim: DIM })[0], c = pane(SIZE, SIZE); c.x.putImageData(im, 0, 0); c.data = im.data.slice(); return c; })));
}
/* 떨어진 돌. up: 아래쪽은 땅에 묻힘 */
export const shards = []; const pressed = [], under = new Set(); let done = 0; /* pressed: 풀이 깔린 네모 */
export function spill(r, x, y, n, seed, big = 0) {
  for (let q = 0; q < n; q++) {
    const v = hash(seed + q, 31), k = v < 0.25 + big ? 2 : v < 0.62 ? 3 : 4, o = { x: x + (hash(seed + q, 33) - 0.5) * 22, y: y + (hash(seed + q, 34) - 0.5) * 18, k, f: floor(hash(seed + q, 32) * 10), up: k === 2 ? 28 : 27, laid: false }; shards.push(o); if (k < 4) pressed.push([o.x, o.y, k === 2 ? 11 : 8]);
    const A = r.area = r.area || areaOf(r); A[0] = min(A[0], o.x - 28); A[1] = min(A[1], o.y * K - 30); A[2] = max(A[2], o.x + 30); A[3] = max(A[3], o.y * K + 4);
  }
}
/* 돌에 깔린 풀인지 */
export const buried = q => under.size > 0 && under.has(q);
function crush() { for (; done < pressed.length; done++) { const [x, y, w] = pressed[done], d = w * 0.8; for (const q of deep() ? around(x, y, d + 14) : Ruin.blades) if (abs(q.x - x) < w && q.y - y > -d && q.y - y < d + 6) under.add(q); } }

/* ---------- 덧댄 판: 그늘이 걷힌 땅과 흩어진 돌. 바뀐 점만 칠하고 나머지는 비워 둠 ---------- */
let over = null, worn = null, mask = null; const jobs = []; /* worn: 지금 판을 댄 땅 */
const areaOf = r => { const [x, y] = r.m.at; return [x - 190, y * K - 170, x + 230, y * K + 150]; };
export const relayLater = r => { if (!jobs.includes(r)) jobs.push(r); };
const SUNNY = FULL.map((v, k) => v / SHADE[k]);
function relay(r) {
  const [ax, ay, bx, by] = r.area || areaOf(r), x0 = max(27, floor(ax)), y0 = max(57, floor(ay)), x1 = min(PW - 27, ceil(bx)), y1 = min(PH - 21, ceil(by)), w = x1 - x0, h = y1 - y0; if (w <= 0 || h <= 0) return;
  const L = worn, cast = shadows(), sh = new Uint8Array(w * h), A = new ImageData(w, h), B = new ImageData(w, h), F = A.data, D = B.data, raw = L.raw; L.cook(y0, y1); r.dug = r.cut;
  Ruin.props.forEach((q, i) => { const m = q.model, o = RUINS[i]; if (m.at[0] > x0 - 260 && m.at[0] < x1 + 260 && m.at[1] * K > y0 - 220 && m.at[1] * K < y1 + 260) castInto(sh, w, h, o && o.parts || m.parts, m.at[0] - x0, m.at[1] - y0 / K, m.yaw, LONG); });
  const rocks = ROCKS.filter(o => o.x > x0 - 260 && o.x < x1 + 260 && o.y * K > y0 - 170 && o.y * K < y1 + 170);
  for (let y = 0, s = 0; y < h; y++) for (let x = 0, i = (y0 + y) * PW + x0; x < w; x++, i++, s++) {
    const was = L.base[i]; if (was && !cast[i]) sh[s] = 1; mask[i] = sh[s]; if (!was === !sh[s]) continue; const j = s * 4, X = x0 + x, Y = y0 + y; F[j + 3] = 255; /* was && !cast: 석상의 그늘은 그대로 */
    if (sh[s]) { for (let k = 0; k < 3; k++) F[j + k] = raw[i * 4 + k]; continue; }
    let d = 24; for (const o of rocks) if (abs(o.x - X) + abs(o.y - Y / K) < 260) d = min(d, gap(o, X, Y / K)); const o = 1 - (1 - max(0, d) / 24) * 0.34, z = (1 - (1 - o) * 0.5) / o, q = L.fog ? L.fog(X, Y) : 0;
    for (let k = 0; k < 3; k++) { const haze = q && L.haze[k]; F[j + k] = mix((raw[i * 4 + k] - haze * 0.84 * q) / (1 - q) * SUNNY[k] * z, haze, q); }
  }
  /* 돌: 오른쪽 아래로 짧은 그늘을 두고 얹음. 벽의 그늘 안에 놓인 돌은 어두운 그림 */
  const P = rockPics(); for (const o of shards) {
    const [day, dim] = P[o.k][o.f], X = round(o.x) - 24 - x0, Y = round(o.y * K) - o.up - y0; if (X + SIZE + 3 < 0 || Y + o.up < 0 || X >= w || Y >= h) continue; const inside = (x, y) => x >= 0 && y >= 0 && x < w && y < h;
    for (let y = 0; y < o.up; y++) for (let x = 0; x < SIZE; x++) if (day.data[(y * SIZE + x) * 4 + 3] && inside(X + x + 3, Y + y)) { const j = ((Y + y) * w + X + x + 3) * 4, i = ((y0 + Y + y) * PW + x0 + X + x + 3) * 4; for (let k = 0; k < 3; k++) F[j + k] = D[j + 3] ? D[j + k] : raw[i + k]; F[j + 3] = 255; }
    for (let y = 0; y < o.up; y++) for (let x = 0; x < SIZE; x++) { const s = (y * SIZE + x) * 4; if (!day.data[s + 3] || !inside(X + x, Y + y)) continue; const n = (Y + y) * w + X + x, j = n * 4; for (let k = 0; k < 3; k++) { D[j + k] = dim.data[s + k]; F[j + k] = sh[n] ? dim.data[s + k] : day.data[s + k]; } F[j + 3] = D[j + 3] = 255; }
  }
  over.lit.x.putImageData(A, x0, y0); over.off.x.putImageData(B, x0, y0);
}
/* 판을 떼고 처음의 땅으로 */
function strip() { if (worn) { worn.mask = worn.base; worn.patch = null; } worn = null; for (const r of RUINS) r.q.tall = r.stood; }
/* 이번 프레임에 쓸 판을 준비. 빛을 셈하기 전에 부름(view/light.js). airborne: 아직 날아가는 돌이 있는지 */
let airborne = false; export const flying = v => { airborne = v; };
export function readyBroken() {
  const hit = shown() && RUINS.some(r => r.hit); if (!hit) { if (worn) strip(); return; }
  const L = land(); if (worn !== L) { /* 처음 부서졌거나, 배경의 깊이를 켜거나 끔 */
    strip(); worn = L; over = over || { lit: pane(PW, PH), off: pane(PW, PH) }; for (const o of [over.lit, over.off]) o.x.clearRect(0, 0, PW, PH); mask = L.base.slice(); L.mask = mask; under.clear(); done = 0; for (const r of RUINS) if (r.hit) { skinOf(r.i); if (r.dug || r.area) relayNow(r); }
  }
  crush(); for (const r of RUINS) r.q.tall = r.hit && r.cut ? min(r.stood, r.t === 'wall' ? 34 : 30) : r.stood;
  if (jobs.length && (!airborne || jobs[0].dug !== jobs[0].cut)) relayNow(jobs.shift()); /* 한 프레임에 하나. 부서지면 바로 그늘을 걷고, 돌이 다 떨어지면 땅에 얹음 */
  if (!jobs.length && !airborne) for (const o of shards) o.laid = true;
  L.patch = RUINS.some(r => { if (!r.dug && !r.area) return false; const [x, y, x1, y1] = r.area || areaOf(r); return x < S.cx + W + 20 && x1 > S.cx - 20 && y < S.cy + H + 20 && y1 > S.cy - 20; }) ? over : null;
}
const relayNow = r => { skinOf(r.i); relay(r); };
/* 아직 판에 얹지 않은 돌을 바로 그림 */
export function drawLoose(sun) { const P = rockPics(); for (const o of shards) if (!o.laid) g.drawImage(P[o.k][o.f][sun(o.x, o.y) ? 0 : 1], 0, 0, SIZE, o.up, round(o.x) - 24, round(o.y * K) - o.up, SIZE, o.up); }
export function mend() { strip(); jobs.length = shards.length = pressed.length = 0; done = 0; under.clear(); airborne = false; for (const r of RUINS) { fresh(r); r.parts = null; } }
