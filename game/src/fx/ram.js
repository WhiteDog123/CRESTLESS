/* 래밍(ram 단계): 준비되면 등 뒤에서 금색 불꽃이 터지고, 달리는 동안 어깨 앞에 눌린 공기가 활처럼 휘고 발밑의 땅이 갈라짐. 빛은 모두 금색. 부딪히면 공기가 유리처럼 깨지고, 이어 땅이 앞으로 부채처럼 솟음. 자세는 art/ram.js
   규칙과 S 의 값은 건드리지 않음. 멈춤(S.stop)이 걸린 동안은 S.t 가 흐르지 않아 부딪힌 순간의 그림이 그대로 붙들림. 수치는 data/look.js 의 ram */
import { IDLE, LOCK, ram } from '../art/ram.js';
import { hash, pane } from '../art/shapes.js';
import { DATA, H, K, W, g } from '../core/config.js';
import { STAGES, deep } from '../core/stages.js';
import { GROUND, S, ramming } from '../core/state.js';
import { sunAt } from '../core/sun.js';
import { cl, dash, out3, pic, px } from './dots.js';
import { clod, from, grassy, luck, rnd } from './ground.js';
const { sin, cos, exp, max, min, floor, round, ceil, abs, hypot, atan2, sign, sqrt, PI } = Math, TAU = PI * 2, D = DATA.look.ram, SKY = DATA.look.sky;
const W0 = '#ffffff', G0 = '#fff0b8', G1 = '#ffd566', G2 = '#f2a72c', G3 = '#8a4a14';
const pack = (r, g, b, a = 255) => (a << 24 | b << 16 | g << 8 | r) >>> 0, rgb = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), ink = (s, a = 1) => pack(...rgb(s), a * 255 | 0);
/* 자주 부르는 잔무늬. 표에서 읽음 */
const TAB = Float32Array.from({ length: 4096 }, (_, i) => hash(i & 63, i >> 6)), cell = (x, y) => TAB[(y & 63) << 6 | x & 63];
const soft = (x, y) => { const X = floor(x), Y = floor(y), u = x - X, v = y - Y, p = cell(X, Y), q = cell(X, Y + 1), a = p + (cell(X + 1, Y) - p) * u; return a + (q + (cell(X + 1, Y + 1) - q) * u - a) * v; };
const ease = u => { u = cl(u); return u * u * (3 - 2 * u); }, pop = u => { u = cl(u) - 1; return 1 + 2.7 * u * u * u + 1.7 * u * u; };
/* 점으로 직접 칠하는 그림판. box: 그림이 든 네모 [왼쪽, 위, 오른쪽, 아래], old: 앞 장의 것 */
const board = (w, h) => { const c = pane(w, h), im = new ImageData(w, h); return Object.assign(c, { im, dots: new Uint32Array(im.data.buffer), box: null, old: null }); };
const wash = c => { const b = c.old = c.box; if (b) for (let y = b[1]; y < b[3]; y++) c.dots.fill(0, y * c.width + b[0], y * c.width + b[2]); c.box = null; };
const lay = c => { const p = c.old, q = c.box; if (!p && !q) return; const [a, b, d, e] = !p ? q : !q ? p : [min(p[0], q[0]), min(p[1], q[1]), max(p[2], q[2]), max(p[3], q[3])]; c.getContext('2d').putImageData(c.im, 0, 0, a, b, d - a, e - b); };

/* ---------- 래밍에서 일어나는 일을 지켜봄 ---------- */
const hits = [], news = []; let pow = 0, ox = 1, oy = 0;
/* 준비된 채 들이받음. 규칙(play/player.js, boss/core.js)이 부름 */
export function rammed(e, heavy) { const a = atan2(S.dy, S.dx), R = heavy ? 34 : 16; news.push({ x: e.x - cos(a) * R, y: e.y - sin(a) * R, a, big: heavy }); }
function strike(o) { ram.broke = S.t; const e = { ...o, t0: S.t, n: round(o.x * 7 + o.y * 3 + hits.length), pics: null }; hits.push(e); if (hits.length > 6) hits.shift(); burst(e); }
export function ramStep() {
  from('ram'); for (const o of news) strike(o); news.length = 0;
  const on = ramming(), a = atan2(S.dy, S.dx); if (on) ram.way = a;
  if (on && !ram.ready) { ram.since = S.t; far = 0; plowed = false; }
  if (!on && ram.ready) { ram.ended = S.t; ram.how = S.t - ram.broke < 0.001 ? 'hit' : S.boost && pow - S.pow > 0.12 ? 'wall' : 'end'; if (ram.how === 'wall') strike({ x: S.x + ox * 24, y: S.y + oy * 24, a: atan2(oy, ox), wall: true }); }
  if (on) { ox = S.dx; oy = S.dy; } ram.ready = on; pow = S.pow;
  while (hits.length && S.t - hits[0].t0 > 1.2) hits.shift();
  while (cracks.length && S.t - cracks[0].t0 > D.life) cracks.shift(); for (let i = slabs.length; i--;) if (S.t - slabs[i].t0 > slabs[i].hold + SINK) slabs.splice(i, 1);
  plow();
}
export function ramReset() { Object.assign(ram, IDLE); hits.length = news.length = slabs.length = cracks.length = 0; pow = 0; plowed = false; riftKey = plateKey = ''; }

/* ---------- 깨지는 공기의 껍질: 앞이 뾰족하고 뒤로 벌어짐 ---------- */
const CW = 260, CH = 200, OX = 130, OY = 120, AIR = { edge: ink(W0), rim: ink(G0, 0.95), soft: ink(G1, 0.62), deep: ink(G2, 0.4) };
const reel = Array.from({ length: 3 }, () => ({ key: '', back: board(CW, CH), front: board(CW, CH) })); let next = 0;
const SIN = Float32Array.from({ length: 2048 }, (_, i) => sin(i / 2048 * TAU)), si = q => SIN[q * 2048 & 2047], co = q => SIN[q * 2048 + 512 & 2047]; /* q: 한 바퀴를 1로 */
/* o: way 방향, tip 앞끝까지의 거리, long 길이, wide 반지름, high 가운데 높이, age 깨진 뒤의 시간. 1/60초마다 한 번만 새로 그림 */
function shell(c, o) {
  const key = [o.way.toFixed(2), round(o.tip), round(o.long), round(o.wide), round(o.age * 60), o.n].join(); if (c.key === key) return c; c.key = key; wash(c.back); wash(c.front);
  const yaw = o.way - PI / 2, ca = cos(yaw), sa = sin(yaw), a = o.age, blow = 1 - exp(-a * 9), NU = round(20 + o.long * 1.1), A = [CW, CH, 0, 0], B = [CW, CH, 0, 0], back = c.back.dots, front = c.front.dots;
  for (let i = 0; i < NU; i++) {
    const u = (i + 0.5) / NU, r = o.wide * u ** 0.86, nr = 2 * o.long * u / o.wide, m = sqrt(nr * nr + 1), NF = round(r * 6) + 6, base = o.tip - o.long * u * u, k0 = nr / m * sa * 0.8, k1 = ca / m * 0.8, k2 = nr / m * 0.6;
    for (let j = 0; j < NF; j++) {
      const t = j / NF, f = t * TAU, sf = si(t); let up = o.high + r * sf * 0.92; if (up < 1) continue; const cf = co(t); let lat = r * cf, fwd = base, col;
      const face = k0 * cf + k1 + k2 * sf, thin = 1 - abs(face);
      /* 조각조각 갈라져 앞으로 날아감 */
      const w = u * 4 + 0.3 * si(t * 3), cu = floor(w), n = 5 + cu * 2, q = t * n + cu * 0.37, Q = floor(q), id = Q + cu * 31 + o.n, life = 0.16 + 0.22 * cell(id, 3); if (a > life) continue;
      const fu = w - cu, fq = q - Q, gap = 0.05 + 0.25 * a / life; if (fu < gap || fu > 1 - gap || fq < gap || fq > 1 - gap || u > 1 - 0.34 * cell(id, 8)) continue;
      const go = blow * (36 + 42 * cell(id, 5)), mid = (Q + 0.5 - cu * 0.37) / n; lat += co(mid) * go * (0.4 + cu * 0.16); up += si(mid) * go * 0.35; fwd += go * (1.5 - cu * 0.18);
      const v = a / life; col = v < 0.3 ? thin > 0.72 ? AIR.edge : thin > 0.5 ? AIR.rim : AIR.soft : v < 0.6 ? thin > 0.5 ? AIR.rim : AIR.soft : thin > 0.5 ? AIR.soft : AIR.deep;
      const X = round(OX + (lat * ca - fwd * sa) * 0.93), Y = round(OY + (lat * sa + fwd * ca) * 0.93 * K - up * 0.744); if (X < 0 || Y < 0 || X >= CW || Y >= CH) continue;
      const far = face < 0, to = far ? back : front, k = Y * CW + X, b = far ? A : B; if (X < b[0]) b[0] = X; if (Y < b[1]) b[1] = Y; if (X >= b[2]) b[2] = X + 1; if (Y >= b[3]) b[3] = Y + 1; if (col >>> 24 >= to[k] >>> 24) to[k] = col;
    }
  }
  c.back.box = A[2] ? A : null; c.front.box = B[2] ? B : null; lay(c.back); lay(c.front); return c;
}
const airAt = (c, x, y) => { if (c.box) pic(c, x - OX, y * K - OY); };
/* ---------- 달리는 동안: 어깨 앞에 눌린 공기. 앞, 옆, 위의 거리로 적고 달리는 쪽에 맞춰 화면에 놓음 ---------- */
const spot = (f, side, up) => { const c = cos(ram.way), s = sin(ram.way); return [S.x + c * f - s * side, (S.y + s * f + c * side) * K - up]; };
/* 옆으로 달릴 때는 세로로, 앞뒤로 달릴 때는 가로로 휜 활. f 앞끝까지의 거리, r 반지름, wide 벌어진 각도, w 굵기 */
function bow(f, r, wide, w, col) { const v = PI / 2 * abs(cos(ram.way)); for (let i = 0, n = round(r * wide * 1.6); i <= n; i++) { const q = i / n * 2 - 1, a = q * wide, [x, y] = spot(f - r + r * cos(a), r * sin(a) * cos(v), 25 + r * sin(a) * sin(v)), z = max(1, round(w * (0.35 + 0.65 * (1 - q * q)))); px(x - z / 2, y - z / 2, z, z, col); } }
function press(a) { const on = out3(a / 0.1), beat = S.t * 9 % 1; bow(32 + 4 * on, 17, 0.95 * on, 4, W0); bow(39 + 6 * beat, 22, 0.75 * (1 - beat), 2, G1); }
/* 준비되는 순간 등 뒤에서 터지는 불꽃 */
const KICK = 0.18;
function kick(a) { const u = a / KICK, w = atan2(-sin(ram.way) * K, -cos(ram.way)), [x, y] = spot(-14 - 12 * out3(u), 0, 38); [-0.6, -0.25, 0, 0.25, 0.6].forEach((q, i) => { const l = (38 + (i === 2 ? 16 : 0) + 8 * hash(i, 5)) * (1 - u * 0.6); dash(x, y, w + q, l, 6 * (1 - u) + 1, G2); dash(x, y, w + q, l * 0.8, 3 * (1 - u) + 1, G0); }); }
/* 부딪힌 자리에서 앞으로 뻗는 다섯 바늘 */
const FLASH = 0.16;
function flash(o) {
  const u = (S.t - o.t0) / FLASH, X = o.x, Y = o.y * K - 24, w = atan2(sin(o.a) * K, cos(o.a)), big = o.big ? 1.35 : o.wall ? 0.8 : 1, go = 16 + 58 * out3(u), t = 4 * (1 - u);
  [-1.15, -0.55, 0, 0.55, 1.15].forEach((r, i) => { const l = (34 + 30 * hash(i, o.n)) * big * (1 - u * 0.5), x = X + cos(w + r) * go, y = Y + sin(w + r) * go; dash(x, y, w + r, l, t + 3, G1); dash(x, y, w + r, l * 0.86, t, W0); });
}

/* ---------- 갈라지는 땅. 빛깔은 [그늘, 햇볕, 빛의 단계를 껐을 때] ---------- */
const TONES = [SKY.shade, SKY.shade.map((v, i) => v + SKY.sun[i]), [1, 1, 1]], shade = (c, m = 1) => TONES.map(T => pack(...c.map((v, i) => min(255, v * m * T[i]) | 0)));
const INK = [['#23231f', '#3b3a34', '#8d8a72', '#a39d82', '#c6c0a0'], ['#2c2216', '#4a3a24', '#7a6640', '#6d7446', '#96a05a']].map(p => p.map(c => shade(rgb(c)))), GLOW = [W0, G1, G2, G3].map(c => ink(c));
const lit = (x, y) => STAGES.light ? sunAt(x, y) : 2, seen = (o, m) => o.x > S.cx - m && o.x < S.cx + W + m && o.y * K > S.cy - m && o.y * K < S.cy + H + m;
/* 땅 조각의 겉은 그 자리 땅의 빛깔을 떼어 옴: [윗면, 잔무늬] */
const PW = GROUND.width, PH = GROUND.height, QUIET = [127, 123, 80], soil = (x, y) => deep() || grassy(x, y) ? 1 : 0; /* 배경 단계에서는 돌길도 흙에 덮여 있고, 트인 땅은 마른 흙빛(QUIET, view/depth.js) */
function skin(x, y) { const c = [0, 0, 0]; let n = 0; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const X = round(x + i * 3), Y = round(y * K + j * 2); if (X < 0 || Y < 0 || X >= PW || Y >= PH) continue; const k = (Y * PW + X) * 4, land = GROUND.row(Y); n++; for (let q = 0; q < 3; q++) c[q] += land[k + q]; } const own = c.map(v => v / (n || 1)), top = deep() ? own.map((v, i) => v * 0.35 + QUIET[i] * 0.65) : own; return [1.12, 0.84].map(m => shade(top, m)); }
const slabs = [], cracks = [], SINK = 0.42, MOST = 72;
/* 한 장: 자리, 기우는 쪽(바깥), 높이, 폭. at 초 뒤에 솟고 hold 뒤에 가라앉음 */
const slab = (x, y, a, high, w, at, hold = 0.12) => { if (slabs.length >= MOST) slabs.shift(); slabs.push({ x, y, a, high, w, t0: S.t + at, hold, m: soil(x, y), v: luck(), top: skin(x + cos(a) * 9, y + sin(a) * 9) }); };
const crack = (x0, y0, x, y, w, at, hot) => { if (cracks.length > 700) cracks.splice(0, 40); cracks.push({ x0, y0, x, y, w, t0: S.t + at, hot, m: soil(x, y) }); };
/* 달리는 동안: 발밑에서 갈라져 뒤로 남음. 앞은 공기의 자리 */
let far = 0, plowed = false, lx = 0, ly = 0; const wob = d => (soft(d / 11, 3) - 0.5) * 9;
function plow() {
  if (!ram.ready) { plowed = false; return; } const c = cos(ram.way), s = sin(ram.way), x = S.x - c * 2, y = S.y - s * 2, d = hypot(x - lx, y - ly); if (!plowed || d > 90) { plowed = true; lx = x; ly = y; return; }
  if (d < 6) return; const ux = (x - lx) / d, uy = (y - ly) / d;
  for (let i = floor(d / 6); i > 0; i--) {
    const X = lx + ux * 6, Y = ly + uy * 6, o = wob(far), q = wob(far + 6), n = round((far += 6) / 6); crack(lx - uy * o, ly + ux * o, X - uy * q, Y + ux * q, (16 + 8 * soft(far / 20, 8)) * 0.8, 0, 0.35); lx = X; ly = Y;
    if (S.t - ram.since >= LOCK) for (const e of [-1, 1]) if ((n + (e > 0 ? 2 : 0)) % 6 === 0) { const j = hash(far, e + 3), w = 13 + 4 * hash(far, e + 6); slab(X - uy * (e * w + q), Y + ux * (e * w + q), ram.way + e * (1.15 + 0.5 * (j - 0.5)), (9 + 13 * j) * 0.75, (16 + 12 * hash(far, e + 9)) * 0.85, 0.015 * hash(far, 4)); }
    if (n % 9 === 0) { const e = luck() < 0.5 ? -1 : 1, v = rnd(60, 150); clod(X, Y, -uy * e * v + ux * 60, ux * e * v + uy * 60, rnd(90, 190), false, rnd(2, 5) | 0); }
  }
}
/* 부딪히면 껍질이 깨진 뒤(D.wait) 앞으로 세 줄기가 뻗음. rays 줄기의 각도, reach 길이, at 조각이 솟는 거리. 가까운 곳은 크고 먼 곳은 작아 힘이 뻗는 쪽이 읽힘. wall 은 벽에 부딪혔을 때 양옆으로 */
const FANS = { foe: { rays: [-0.68, 0, 0.68], reach: [0.86, 1, 0.86], at: [[27, 54, 81], [18, 45, 72, 108], [18, 63]] }, wall: { rays: [-1.2, 1.2], reach: [1, 1], at: [[27], [18]] } };
function burst(o) {
  const F = o.wall ? FANS.wall : FANS.foe, big = o.big ? 1.25 : o.wall ? 0.6 : 1;
  F.rays.forEach((r, k) => {
    const a = o.a + r, L = (o.wall ? 70 : (132 - 34 * abs(r)) * F.reach[k]) * big, up = F.at[k]; let x = o.x, y = o.y, n = 0;
    for (let d = 9; d < L; d += 9) {
      const w = (soft(d / 14, k * 9 + o.n) - 0.5) * 12, X = o.x + cos(a) * d - sin(a) * w, Y = o.y + sin(a) * d + cos(a) * w, at = D.wait + (d < 34 ? 0 : (d - 34) / 620), u = d / L; crack(x, y, X, Y, (18 - 14 * u) * big, at, 0.75); x = X; y = Y;
      if (n >= up.length || d < up[n] * (o.wall ? 1 : big) - 0.1) continue; const e = r ? (n % 2 ? -sign(r) : sign(r)) : n % 2 ? 1 : -1; n++; /* 줄기의 양쪽에 번갈아 */
      slab(X - sin(a) * e * (13 - 6 * u), Y + cos(a) * e * (13 - 6 * u), a + e * (0.75 + 0.5 * hash(d, k)), (27 - 16 * u) * big * D.rise * rnd(0.85, 1.12), (28 - 12 * u) * rnd(0.9, 1.1), at, 0.16);
    }
  });
  for (let i = 0; i < D.dirt; i++) { const a = o.a + rnd(-0.9, 0.9), v = rnd(90, 260); clod(o.x, o.y, cos(a) * v, sin(a) * v, rnd(120, 260), false, rnd(2, 5) | 0); }
}
/* 풀 한 포기의 [눕힘, 밝기]. 달리는 앞에서 양쪽으로 갈라짐. 지나간 뒤에는 부스트의 물결이 이어받음 */
export function ramWind(q) {
  if (!ram.ready) return null; const dx = q.x - S.x, dy = q.y - S.y; if (dx > 95 || dx < -95 || dy > 95 || dy < -95) return null;
  const c = cos(ram.way), s = sin(ram.way), u = dx * c + dy * s, v = dy * c - dx * s; if (u < -30 || u > 78 || abs(v) > 40) return null; const to = -s * sign(v) + c * 0.6; return [(abs(to) < 0.3 ? sign(v) : sign(to)) * 8, 0];
}

/* ---------- 땅을 그림: 그림판에 점으로 칠해 한 번에 옮김 ---------- */
let to = null, tw = 0, tx = 0, ty = 0, cx0 = 0, cy0 = 0, cx1 = 0, cy1 = 0; /* 지금 칠하는 판과 그 폭, 판의 왼쪽 위가 놓일 땅의 자리, 칠해도 되는 네모 */
const dab = (x, y, w, h, col) => { x -= tx; y -= ty; const X0 = max(cx0, x), X1 = max(X0, min(cx1, x + w)), Y1 = min(cy1, y + h); for (let j = max(cy0, y); j < Y1; j++) to.fill(col, j * tw + X0, j * tw + X1); };
/* 금: 화면만 한 판 하나. 1/30초마다 한 번만 다시 칠함 */
const RW = W + 80, RH = H + 70, rift = board(RW, RH); let riftKey = '', riftX = 0, riftY = 0;
export function drawRam() {
  if (!cracks.length && !rift.box) return; const key = floor(S.t * 30 + 1e-6) + ',' + cracks.length, x = floor(S.cx), y = floor(S.cy);
  if (key !== riftKey || abs(x - 40 - riftX) > 30 || abs(y - 35 - riftY) > 25) {
    riftKey = key; riftX = x - 40; riftY = y - 35; wash(rift); const see = cracks.filter(o => S.t >= o.t0 && seen(o, 30)), b = [RW, RH, 0, 0];
    for (const o of see) { const X = o.x - riftX, Y = o.y * K - riftY; o.l = lit(o.x, o.y); b[0] = min(b[0], X - 34); b[1] = min(b[1], Y - 34); b[2] = max(b[2], X + 34); b[3] = max(b[3], Y + 34); }
    if (see.length) { b[0] = max(0, floor(b[0])); b[1] = max(0, floor(b[1])); b[2] = min(RW, ceil(b[2])); b[3] = min(RH, ceil(b[3])); if (b[2] > b[0] && b[3] > b[1]) { rift.box = b; to = rift.dots; tw = RW; tx = riftX; ty = riftY; [cx0, cy0, cx1, cy1] = b; layCracks(see); } }
    lay(rift);
  }
  if (rift.box) pic(rift, riftX, riftY);
}
function layCracks(see) { /* 넓은 것부터 한 겹씩: 흙 테두리, 어두운 틈, 속의 빛. 조각끼리 이음매가 보이지 않게 */
  for (let pass = 0; pass < 3; pass++) for (const o of see) {
    const a = S.t - o.t0, hot = a / o.hot; if (pass === 2 && hot >= 1 || a > D.life - 1.2 && cell(round(o.x), round(o.y)) < (a - D.life + 1.2) / 1.2) continue;
    const dx = o.x - o.x0, dy = o.y - o.y0, d = hypot(dx, dy) || 1, n = max(1, round(max(abs(dx), abs(dy) * K) / 2)), open = (a < 0.05 ? 0.4 + a * 12 : 1) * (1 - 0.75 * ease((a - 0.25) / 1.6)) * o.w;
    const col = pass ? pass === 1 ? INK[o.m][0][o.l] : GLOW[min(3, floor(hot * 4))] : INK[o.m][2][o.l], wide = pass ? pass === 1 ? open : max(2, open * 0.42 * (1 - hot * 0.7)) : open + 4, w = max(2, wide * abs(dy / d)), h = max(2, wide * abs(dx / d) * K);
    for (let i = 0; i <= n; i++) dab(round(o.x0 + dx * i / n - w / 2), round((o.y0 + dy * i / n) * K - h / 2) + (pass ? 0 : 1), round(w), round(h), col);
  }
}
/* 솟은 땅 조각: 한 판의 칸마다 한 장씩 칠해 두고, 앞뒤 차례대로 떼어 씀 */
const CELL = [88, 76, 44, 54], PC = 9, plate = board(CELL[0] * PC, CELL[1] * MOST / PC); let plateKey = '';
function layPlate(all) {
  const key = floor(S.t * 60 + 1e-6) + ',' + all.map(o => o.t0.toFixed(3)).join(); if (key === plateKey) return; plateKey = key; wash(plate); if (all.length) plate.box = [0, 0, CELL[0] * min(PC, all.length), CELL[1] * ceil(all.length / PC)];
  to = plate.dots; tw = plate.width; all.forEach((o, i) => { cx0 = i % PC * CELL[0]; cy0 = floor(i / PC) * CELL[1]; cx1 = cx0 + CELL[0]; cy1 = cy0 + CELL[1]; o.at = [cx0, cy0, round(o.x) - CELL[2], round(o.y * K) - CELL[3]]; tx = o.at[2] - cx0; ty = o.at[3] - cy0; laySlab(o); }); lay(plate);
}
function poly(p, col) { let y0 = 1e9, y1 = -1e9; for (const v of p) { y0 = min(y0, v[1]); y1 = max(y1, v[1]); } for (let y = round(y0); y < y1; y++) { let a = 1e9, c = -1e9; for (let i = 0; i < p.length; i++) { const s = p[i], e = p[(i + 1) % p.length], yy = y + 0.5; if ((s[1] > yy) === (e[1] > yy)) continue; const x = s[0] + (e[0] - s[0]) * (yy - s[1]) / (e[1] - s[1]); a = min(a, x); c = max(c, x); } if (c > a) dab(round(a), y, max(1, round(c) - round(a)), 1, col); } }
function laySlab(o) { /* 안쪽 모서리가 들린 땅 한 장. 바깥 모서리는 땅에 붙어 있음 */
  const a = S.t - o.t0, up = a < 0.045 ? a / 0.045 : a < o.hold ? 1 + 0.14 * sin((a - 0.045) * 40) * exp(-(a - 0.045) * 20) : 1 - ease((a - o.hold) / SINK); if (up <= 0.03) return;
  const l = lit(o.x, o.y), P = INK[o.m], c = cos(o.a), s = sin(o.a), high = o.high * up, w = o.w / 2, long = o.w * 0.62, at = (f, side, z) => [o.x + c * f - s * side, (o.y + s * f + c * side) * K - z], q = o.v, thick = 3 + round(3 * q);
  const i0 = at(high * 0.25, -w * (0.7 + 0.4 * q), high * (0.75 + 0.25 * q)), im = at(high * 0.25 - 4 * q, w * (q - 0.5) * 0.8, high * 1.08), i1 = at(high * 0.25 + 2, w * (1.1 - 0.4 * q), high * (1 - 0.3 * q)), o0 = at(long * (0.8 + 0.3 * q), -w * (0.9 - 0.5 * q), 0), o1 = at(long * (1.1 - 0.3 * q), w * (0.5 + 0.5 * q), 0), low = p => [p[0], p[1] + thick], side = [i0, im, i1, low(i1), low(im), low(i0)];
  if (s < 0.2) { poly([i0, im, i1, at(2, w * 0.8, 0), at(2, -w * 0.8, 0)], P[0][l]); poly(side, P[2][l]); } /* 먼 쪽: 들린 땅의 밑과 갈라진 단면 */
  poly([i0, im, i1, [o1[0], o1[1] + 2], [o0[0], o0[1] + 2]], P[0][l]); poly([i0, im, i1, o1, o0], o.top[0][l]);
  for (let k = 0; k < 9; k++) { const u = 0.12 + 0.76 * hash(k, q * 50), v = 0.12 + 0.76 * hash(k + 20, q * 50), x = (i0[0] * (1 - u) + i1[0] * u) * (1 - v) + (o0[0] * (1 - u) + o1[0] * u) * v, y = (i0[1] * (1 - u) + i1[1] * u) * (1 - v) + (o0[1] * (1 - u) + o1[1] * u) * v; dab(round(x), round(y), k % 3 ? 3 : 2, 1, o.top[1][l]); }
  if (s >= 0.2) poly(side.map(p => [p[0], p[1] - 1]), P[1][l]);
  if (high > 5) for (const [p, r] of [[i0, im], [im, i1]]) { const n = max(1, round(hypot(r[0] - p[0], r[1] - p[1]))); for (let i = 0; i <= n; i++) dab(round(p[0] + (r[0] - p[0]) * i / n), round(p[1] + (r[1] - p[1]) * i / n) - 1, 2, 2, P[4][l]); }
}
const peel = o => g.drawImage(plate, o.at[0], o.at[1], CELL[0], CELL[1], o.at[2], o.at[3], CELL[0], CELL[1]);

/* ---------- 층 ---------- */
export function listRam(list) {
  if (ram.ready) {
    const a = S.t - ram.since, back = sin(ram.way) < -0.5 ? -1 : 1; /* 뒤로 달릴 때는 앞의 공기가 기사에게 가려짐 */
    if (!S.swing && (ram.broke < ram.since || S.t - ram.broke > 0.12)) list.push([S.y + 0.6 * back, () => press(a)]);
    if (a < KICK) list.push([S.y - 0.7 * back, () => kick(a)]);
  }
  for (const e of hits.filter(e => S.t - e.t0 < 0.38).slice(-3)) {
    const k = e.big ? 1.3 : 1, c = shell(e.pics || (e.pics = reel[next++ % 3]), { way: e.a, tip: e.wall ? 6 : 34 * k, long: e.wall ? 10 : 58 * k, wide: (e.wall ? 42 : 48) * k, high: 34, age: S.t - e.t0, n: e.n });
    list.push([e.y - 26, () => airAt(c.back, e.x, e.y)], [e.y + 30, () => airAt(c.front, e.x, e.y)]); if (S.t - e.t0 < FLASH) list.push([e.y + 44, () => flash(e)]);
  }
  const all = slabs.filter(o => S.t >= o.t0 && seen(o, 40)); if (all.length) { layPlate(all); for (const o of all) list.push([o.y, () => peel(o)]); }
}
export function shineRam(add) {
  if (ram.ready) add(S.x + cos(ram.way) * 40, S.y + sin(ram.way) * 40, 74, [150, 200, 255], 0.35, 20, S);
  for (const o of hits) { const a = S.t - o.t0; if (a < FLASH) add(o.x, o.y, 95, [190, 220, 255], 0.4 * (1 - a / FLASH), 24, S); }
}
/* 처음 쓰는 판을 미리 올려 둠. view/warm.js */
export function warmRam() { for (const c of [rift, plate, ...reel.flatMap(r => [r.back, r.front])]) { c.getContext('2d').putImageData(c.im, 0, 0); g.drawImage(c, 0, 0); } }
/* 검사용: 솟은 땅과 금과 부딪힌 자리의 수 */
export const quaked = () => ({ slabs: slabs.length, cracks: cracks.length, hits: hits.length });
