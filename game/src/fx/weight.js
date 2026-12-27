/* 보스의 무게. 힘을 모으고 출발하고 멈추는 순간은 눌리고 들리는 몸, 달리는 동안은 갈라지는 땅, 지나간 뒤에는 넓게 갈라졌다 일어서는 풀
   멈추거나 일어섰다 내려앉으면 앞바퀴 한 점에서 땅이 깨지며 울림이 퍼짐. 새로 출발하면 앞의 자국은 빨리 물러남
   보스가 한 일을 보고 그리기만 함. 규칙과 S 의 값은 건드리지 않고, 양은 달린 거리와 흐른 시간으로 정함. 수치는 data/look.js */
import { hash, pane as plain } from '../art/shapes.js';
import { DATA, H, K, MH, MW, W, g } from '../core/config.js';
import { FOES } from '../core/registry.js';
import { STAGES } from '../core/stages.js';
import { ROCKS, S, gap } from '../core/state.js';
import { sunAt } from '../core/sun.js';
import { cl } from './dots.js';
import { clod, from, grassy, luck, puff, rnd } from './ground.js';
const { sin, cos, hypot, max, min, floor, ceil, round, abs, atan2, exp, sign, PI } = Math, D = DATA.look.weight, SKY = DATA.look.sky, RAD = PI / 180;
const ease = u => { u = cl(u); return u * u * (3 - 2 * u); }, diff = (a, b) => atan2(sin(a - b), cos(a - b)), pane = (w, h) => { const c = plain(w, h); c.x = c.getContext('2d'); return c; };
/* 땅의 한 점: 0 그늘, 1 햇볕, 2 빛의 단계를 껐을 때 */
const TONES = [SKY.shade, SKY.shade.map((v, i) => v + SKY.sun[i]), [1, 1, 1]], lit = (x, y) => STAGES.light ? sunAt(x, y) : 2, seen = (x, y, m) => x > S.cx - m && x < S.cx + W + m && y * K > S.cy - m && y * K < S.cy + H + m;
const AXLE = 37, boss = () => S.scene ? null : S.foes.find(e => FOES[e.kind].heavy && !(e.drop > 0)); /* AXLE: 몸 가운데에서 바퀴까지 */

let now = 0, count = 0, digging = null, last = null, flowing = [], ringing = [];
const runs = [], thuds = [], trails = [], lumps = [], dents = [], w = {}; /* runs 곧게 달린 길, thuds 바퀴가 땅을 친 순간, trails 파인 골, lumps 솟은 흙벽, dents 깨진 땅 */
const fade = (t, life) => (1 - cl(t / life)) ** 0.75, thin = o => o.quick === undefined ? 1 : 1 - ease((now - o.quick) / D.clear);
const drop = (list, f) => { let n = 0; for (const o of list) if (f(o)) list[n++] = o; list.length = n; };

/* ---------- 보스가 무엇을 하는지 지켜봄 ---------- */
const wheel = (e, s) => ({ x: e.x + cos(e.face) * AXLE * s, y: e.y + sin(e.face) * AXLE * s });
function thud(e, s, power, rings) { const o = { ...wheel(e, s), a: e.face, power, rings, t0: now, n: ++count }; if (rings) thuds.push(o); return o; }
/* 앞의 자국을 물러나게 함. 방금 깨진 자리에서 다시 출발하면 그 자국을 그대로 씀 */
function recede(p) {
  for (const set of [trails, lumps, runs]) for (const o of set) if (o.quick === undefined) o.quick = now;
  let here = false; for (const o of dents) if (hypot(o.x - p.x, o.y - p.y) < 55 && now - o.t0 < 1.2) here = true; else if (o.quick === undefined) o.quick = now; return here;
}
export function weightStep(dt) {
  now += dt; from('weight'); const e = boss();
  if (e) watch(e, dt); else { w.e = null; digging = last = null; }
  drop(runs, r => now - r.end < 3.8); drop(thuds, o => now - o.t0 < 1.1); drop(trails, t => now - t.end < D.life && thin(t) > 0.02); drop(lumps, o => now - o.t0 < o.life && thin(o) > 0.02); drop(dents, o => now - o.t0 < D.dent && thin(o) > 0.02);
  flowing = runs.filter(r => thin(r) > 0.02); ringing = thuds;
}
function watch(e, dt) {
  if (w.e !== e) { Object.assign(w, { e, st: e.state, x: e.x, y: e.y, face: e.face, run: null, launch: -9, stop: -9, land: -9, down: -1, dur: 0.3, fall: 0.2, hard: false }); digging = last = null; }
  if (e.state !== w.st) {
    if (e.state === 'rush') { w.launch = now; w.dur = min(0.3, e.left / 760 * 0.5); const o = thud(e, -1, e.last ? 1.3 : 1); if (!recede(o)) dent(o); }
    if (w.st === 'rush' && e.state !== 'die') { w.stop = now; w.hard = e.left > 1; w.fall = min(0.24, max(0.13, e.t * 0.62)); dent(thud(e, 1, w.hard ? 1.35 : 1, true)); }
    w.down = w.st === 'shoot' && e.state !== 'die' ? now + 0.2 : -1; w.st = e.state;
  }
  if (w.down > 0 && now >= w.down) { w.down = -1; w.land = now; dent(thud(e, 1, 1.1, true)); }
  const mx = e.x - w.x, my = e.y - w.y, d = hypot(mx, my), jump = d > 60 + 1600 * dt; if (jump) { w.run = null; digging = last = null; } /* 달린 것이 아니라 옮겨진 것 */
  const going = !jump && (e.state === 'rush' || e.state === 'back') && d > 25 * dt;
  if (going) {
    const c = mx / d, s = my / d; if (!w.run || w.run.c * c + w.run.s * s < 0.995) runs.push(w.run = { x: w.x, y: w.y, c, s, len: 0, t0: now - dt, v: 1, fast: e.state === 'rush' });
    const r = w.run; r.len = hypot(e.x - r.x, e.y - r.y); r.v = max(60, r.len / max(0.001, now - r.t0)); r.end = now;
  } else if (dt) w.run = null;
  if (dt) plow(e, going); w.x = e.x; w.y = e.y; w.face = e.face;
}
/* 힘을 모은 정도 0~1. 다 모으면 떨지 않고 멈춰 있음 */
function gather(e) { if (e.state !== 'aim' && e.state !== 'still') return 0; const wait = e.age + e.t, late = now - w.stop < e.age + 0.05 ? w.fall * 0.8 : now - w.land < e.age ? 0.26 : 0; return 1 - (1 - cl((e.age - late) / max(0.05, min(0.2, (wait - late) * 0.6)))) ** 3; }

/* ---------- 눌리는 몸: 용수철처럼 눌리고, 바퀴가 땅에 잠기고, 앞뒤로 기울어짐 ---------- */
let built = 0; /* 보스를 새로 만든 횟수 */
export function bend(model, e) {
  built++; if (!STAGES.weight || w.e !== e || e.stun > 0 || e.state === 'die' || e.state === 'molt') return model;
  const c = gather(e), spring = (t, k) => t > 0 && t < 0.6 ? k * exp(-t * 9) * cos(t * 22) : 0; let press = D.press * c, sink = D.sink * (e.state === 'still' ? 1.4 : 1) * c, tilt = 0, py = -40;
  if (e.state === 'rush') { const a = now - w.launch, T = w.dur; sink = D.sink * (1 - cl(a / 0.05)); press = D.press * (1 - cl(a / 0.05)) + spring(a - T, 9); tilt = D.rear * (e.last ? 1.2 : 1) * (a < T * 0.3 ? ease(a / T / 0.3) : a < T ? 1 - ((a / T - 0.3) / 0.7) ** 2.2 : 0); }
  else { const b = now - w.stop; if (b < w.fall) { const u = b / w.fall; py = 40; tilt = -D.nose * (w.hard ? 1.35 : 1) * (u < 0.3 ? ease(u / 0.3) : 1 - ((u - 0.3) / 0.7) ** 2.2); press += 6 * sin(u * PI); sink += 5 * (1 - u); } else press += spring(b - w.fall, 9); }
  if (e.state === 'shoot') { sink = 6 * ease(e.age / 0.3); const q = S.t - e.shotAt; press = q > 0 && q < 0.3 ? 5 * exp(-q * 14) : 0; }
  const l = now - w.land; press += spring(l, 12); if (l < 0.3) sink += 5 * exp(-l * 12);
  if (abs(press) + sink + abs(tilt) < 0.05) return model; const C = cos(tilt * RAD), N = sin(tilt * RAD);
  return model.map(p => ({ ...p, fin: v => { let [x, y, z] = p.fin(v); if (p.tag !== 'w') z -= press * cl(z / 30); y -= py; return [x, py + y * C - z * N, y * N + z * C - sink]; } }));
}

/* ---------- 그림 재료. 저마다 그늘, 햇볕, 빛을 껐을 때의 세 벌 ---------- */
const SOIL = ['#2c2216', '#4a3a24', '#54452b', '#7a6640', '#a18a58'], ROCK = ['#23231f', '#3b3a34', '#6b695a', '#8d8a72', '#b8b293'], GROUNDS = [ROCK, SOIL]; /* 0 돌바닥, 1 흙 */
const known = new Map(), rgb = c => { let v = known.get(c); if (!v) known.set(c, v = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16))); return v; };
const word = (c, T) => { const [r, a, b] = rgb(c).map((v, i) => min(255, v * T[i]) | 0); return (255 << 24 | b << 16 | a << 8 | r) >>> 0; }, tint = c => TONES.map(T => `rgb(${rgb(c).map((v, i) => min(255, v * T[i]) | 0).join()})`);
const trio = (W0, H0, f) => { const dots = Array.from({ length: W0 * H0 }, (_, i) => f(i % W0, floor(i / W0))); return TONES.map(T => { const c = pane(W0, H0), im = c.x.createImageData(W0, H0), o = new Uint32Array(im.data.buffer); dots.forEach((v, i) => { if (v) o[i] = word(v, T); }); c.x.putImageData(im, 0, 0); return c; }); };
const disc = (rx, ry, col, v, rag) => { const w0 = round(rx) * 2 + 2, h0 = round(ry) * 2 + 2; return trio(w0, h0, (X, Y) => hypot((X + 0.5 - w0 / 2) / rx, (Y + 0.5 - h0 / 2) / ry) + (hash(X + v * 31, Y + v) - 0.5) * rag < 1 ? col : 0); };
const TRENCH = GROUNDS.map(P => [0, 1, 2, 3].map(v => ({ rim: disc(14, 8.6, P[3], v, 0.35), wall: disc(11.5, 7, P[0], v + 9, 0.16), bed: disc(8, 4.4, P[1], v + 17, 0.12) })));
/* 솟은 흙벽 한 덩이. 풀밭에서는 뒤집힌 잔디가 얹히고, 돌바닥에서는 깨진 판석이 섬. 높이 일곱 가지를 한 장에 모음 */
const HI = [2, 4, 7, 11, 15, 19, 23], LW = 26, LH = 28;
function clump(m, v, H0, X, Y) {
  const c = X - 12, z = H0 + 3 - Y, P = GROUNDS[m], q = hash(X >> 1, v * 13) * 0.14; let top;
  if (m) top = (H0 + 1) * (1 - abs(c / 12.6 + (hash(v, 3) - 0.5) * 0.24) ** 2.1 - q); else { const tilt = (v % 2 ? 1 : -1) * (0.25 + v * 0.05), lean = c - tilt * z * 0.8, wide = 8.5 - v * 0.5; top = abs(lean) < wide ? (H0 + 1) * (0.86 + 0.14 * sin(v * 2)) + lean * tilt * 0.7 : 0; if (z >= 0 && z <= top) return lean < -wide + 1 || top - z < 1.2 ? P[4] : lean > wide - 3 ? P[1] : P[hash(X >> 2, (Y >> 2) + v) > 0.75 ? 2 : 3]; if (z >= 0 && z < 2 && abs(c) < 11 && hash(X, v) > 0.4) return P[2]; return 0; }
  if (z > top || z < 0) return 0; const u = z / max(1, top); if (m && H0 > 5 && top - z < 2.2 && hash(X + v * 7, H0) > 0.35) return hash(X, v) > 0.5 ? '#8a9155' : '#6d7446';
  return P[(c < -4 ? 3 : c < 4 ? 2 : 1) + (u > 0.72 ? 1 : 0) - (hash(X + v * 9, Y) > 0.8 ? 1 : 0)];
}
const LUMPS = trio(LW * 42, LH * 2, (X, Y) => { const i = floor(X / LW), n = i % 7, x = X % LW, y = Y % LH; return x < 25 && y < HI[n] + 4 ? clump(floor(Y / LH), floor(i / 7), HI[n], x, y) : 0; });
/* 둘레를 함께 보고 흙(1)인지 돌바닥(0)인지 정함. 판석 사이의 풀 한 줌에 바뀌지 않게 */
const soil = (x, y) => { let n = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) n += grassy(x + i * 13, y + j * 13) ? 1 : 0; return n > 5 ? 1 : 0; };

/* ---------- 갈라지는 땅: 뒷바퀴가 골을 파고 흙벽이 양옆으로 솟았다 무너짐 ---------- */
const GAP = 4.5, ROOM = 700;
function lump(x, y, nx, ny, tall) { if (lumps.length < 900 && !ROCKS.some(q => abs(q.x - x) + abs(q.y - y) < 260 && gap(q, x, y) < 2)) lumps.push({ x: x + rnd(-1.5, 1.5), y: y + rnd(-1.5, 1.5), nx, ny, H: tall, t0: now, life: 4.2 * rnd(0.85, 1), v: floor(luck() * 6), m: soil(x, y), at: -9, l: 0 }); }
function plow(e, going) {
  const p = wheel(e, e.state === 'back' ? 1 : -1), o = last; if (!o || !going || o.st !== e.state) { last = { ...p, st: e.state }; digging = null; return; }
  const L = hypot(p.x - o.x, p.y - o.y), n = floor(L / GAP); if (!n) return; const c = (p.x - o.x) / L, s = (p.y - o.y) / L, low = e.state === 'back' ? 0.45 : 1, hot = e.phase === 2 && e.state === 'rush';
  for (let i = 1; i <= n; i++) {
    const x = o.x + c * GAP * i, y = o.y + s * GAP * i, m = soil(x, y);
    if (!digging || digging.full) { const was = digging; trails.push(digging = { seg: was ? was.seg.slice(-7) : [], skip: was ? min(7, was.seg.length) : 0, n: was ? was.n : 0, end: now, hot, c, s }); }
    const j = ++digging.n; digging.end = now; digging.seg.push({ x, y, c, s, v: floor(luck() * 4), m, t0: now, n: j, hot }); if (hypot(x - digging.seg[0].x, y - digging.seg[0].y) > ROOM) digging.full = true;
    if (j % 2 === 0) for (const q of [-1, 1]) { if (!m && (j / 2 + (q > 0 ? 1 : 0)) % 3) continue; lump(x - s * q * 15, y + c * q * 15, -s * q, c * q, (9 + 11 * (0.5 + 0.5 * sin(j * 0.29 + q * 2) * sin(j * 0.11 + 1)) + 5 * hash(j, q + 3)) * low); }
    if (j % D.dirt === 0) { const q = luck() < 0.5 ? -1 : 1, v = rnd(60, 170); clod(x - s * q * 14, y + c * q * 14, -s * q * v + c * 60, c * q * v + s * 60, rnd(110, 230), false, floor(rnd(3, 6))); }
    if (j % D.dust === 0) { const q = luck() < 0.5 ? -1 : 1; puff(x - s * q * 18, y + c * q * 18, 0, -s * q * 60, c * q * 60, 6, rnd(5, 8), rnd(0.4, 0.7), 3.5); }
  }
  last = { x: o.x + c * GAP * n, y: o.y + s * GAP * n, st: o.st };
}
const FLECK = [['#33342f', '#5d5b50'], ['#2e2a24', '#6b5836']];
/* 골 한 토막들을 x 에 칠함. 테두리는 rim 번째부터 */
function cut(x, X, Y, segs, rim) {
  const at = (im, p, dy) => x.drawImage(im, round(p.x - im.width / 2) - X, round(p.y * K - im.height / 2 + dy) - Y); for (const p of segs) p.l = lit(p.x, p.y);
  for (let i = max(0, rim); i < segs.length; i++) { const p = segs[i]; at(TRENCH[p.m][p.v].rim[p.l], p, 2); } for (const p of segs) at(TRENCH[p.m][p.v].wall[p.l], p, 0); for (const p of segs) at(TRENCH[p.m][p.v].bed[p.l], p, 2);
  for (const p of segs) if (p.n % 2 === 0) { x.fillStyle = FLECK[p.m][p.l ? 1 : 0]; for (let i = -5; i <= 5; i++) { const b = abs(i) * 0.7; x.fillRect(round(p.x - p.s * i - p.c * b) - X, round((p.y + p.c * i - p.s * b) * K) + 2 - Y, 1, 1); } }
}
/* 골마다 한 장을 두고 새로 파인 만큼만 덧그림. 다 파인 뒤에는 구름이 지나가면 따라 어두워지게 가끔 다시 칠함 */
function carve(t) {
  const n = t.seg.length;
  if (!t.pic) { const a = t.seg[0], x = a.x + t.c * (ROOM + 60), y = a.y + t.s * (ROOM + 60); t.X = floor(min(a.x, x)) - 40; t.Y = floor(min(a.y, y) * K) - 40; t.pic = pane(ceil(abs(x - a.x)) + 80, ceil(abs(y - a.y) * K) + 80); t.done = 0; t.made = now; }
  if (t.done && now - t.end > 0.3 && now - t.made > 0.3) { t.made = now; t.done = 0; t.pic.x.clearRect(0, 0, t.pic.width, t.pic.height); }
  if (t.done < n) { const a = max(0, t.done - 7); cut(t.pic.x, t.X, t.Y, t.seg.slice(a), max(t.done, t.skip) - a); t.done = n; }
}
/* 흉폭화한 보스가 지나간 골 바닥은 달아올랐다가 식음 */
function heat(p) { const a = now - p.t0; if (a > 1.1 || !seen(p.x, p.y, 20)) return; const r = a < 0.2 ? 5 : a < 0.6 ? 4 : 2; g.fillStyle = a < 0.2 ? '#ffb27a' : a < 0.5 ? '#e8501c' : a < 0.85 ? '#a5341a' : '#5a2214'; for (let i = -r; i <= r; i += 2) if (hash(p.n * 3 + i, p.v) > a * 0.6) g.fillRect(round(p.x - p.s * i), round((p.y + p.c * i) * K) + 1, 3, 2); }
function drawTrenches() {
  for (const t of trails) {
    carve(t); const X = max(t.X, floor(S.cx) - 20), Y = max(t.Y, floor(S.cy) - 20), wide = min(t.X + t.pic.width, floor(S.cx) + W + 20) - X, high = min(t.Y + t.pic.height, floor(S.cy) + H + 20) - Y; if (wide <= 0 || high <= 0) continue;
    g.globalAlpha = fade(now - t.end, D.life) * thin(t); g.drawImage(t.pic, X - t.X, Y - t.Y, wide, high, X, Y, wide, high); if (t.hot && now - t.end < 1.1) for (let i = t.skip; i < t.seg.length; i++) heat(t.seg[i]); g.globalAlpha = 1;
  }
}
/* 돌진 예고 위에 걸친 흙은 낮고 옅게 물러남 */
function clear(e, x, y) { if (!e || e.state !== 'aim' && e.state !== 'still') return 0; const dx = x - e.x, dy = y - e.y, u = dx * cos(e.face) + dy * sin(e.face), v = abs(dy * cos(e.face) - dx * sin(e.face)); return u < 30 || v > 44 ? 0 : cl((44 - v) / 10) * cl(e.age / 0.12); }
function listLumps(list) {
  const e = boss();
  for (const o of lumps) {
    if (!seen(o.x, o.y, 30)) continue; const a = now - o.t0, up = a < 0.08 ? a / 0.08 : a < 0.2 ? 1 : a < 0.5 ? 1 - 0.62 * ease((a - 0.2) / 0.3) : 0.38 * (1 - cl((a - 0.5) / (o.life - 0.5)) * 0.75), out = 7 * ease((a - 0.12) / 0.35), x = o.x + o.nx * out, y = o.y + o.ny * out, c = clear(e, x, y), q = thin(o);
    const z = o.H * up * (1 - 0.7 * c) * (0.4 + 0.6 * q), alpha = (a < 0.6 ? 1 : fade(a - 0.6, o.life - 0.6)) * (1 - 0.75 * c) * q; let i = 0; while (i < 6 && HI[i + 1] <= z + 1) i++;
    if (now - o.at > 0.12 || o.l > 1 === STAGES.light) { o.at = now; o.l = lit(x, y); } const high = HI[i] + 4;
    list.push([y, () => { g.globalAlpha = alpha; g.drawImage(LUMPS[o.l], (o.v * 7 + i) * LW, o.m * LH, 25, high, round(x - 12), round(y * K) - high + 2, 25, high); g.globalAlpha = 1; }]);
  }
}

/* ---------- 깨지는 땅: 바퀴에 눌려 조각조각 들렸다가 내려앉은 채 옅어짐 ---------- */
const DW = 132, DH = 92, INK = GROUNDS.map(P => P.map(tint)), TOP = [['#a39d82', '#b8b293'], ['#6d7446', '#8a9155']].map(a => a.map(tint)), spare = [];
function dent(o) {
  const R = (o.rings ? 27 : 25) * (0.8 + 0.2 * o.power), wedges = []; let a = rnd(0, 1);
  for (let i = 0; i < 8; i++) { const da = PI / 4 * rnd(0.55, 1.45), big = luck(); if (big > 0.2) wedges.push({ a: a + rnd(0, 0.12), b: a + da * rnd(0.8, 0.98), q: rnd(0.42, 0.78), r: R * (0.8 + 0.6 * big), h: (2 + 11 * big * big) * o.power, tip: rnd(0.9, 1.25) }); a += da; }
  const cracks = Array.from({ length: 7 }, (_, i) => { let r = R * 0.9, q = i / 7 * 2 * PI + rnd(-0.3, 0.3); const pts = [], end = R * rnd(1.5, 2.1); while (r < end) { pts.push([cos(q) * r, sin(q) * r]); r += 4; q += rnd(-0.12, 0.12); } return pts; });
  dents.push(Object.assign(o, { R, cracks, m: soil(o.x, o.y), wedges: wedges.sort((p, q) => sin((p.a + p.b) / 2) - sin((q.a + q.b) / 2)), pic: null, l: -1, done: false }));
  for (let i = 0; i < (o.rings ? 9 : 5); i++) { const b = rnd(0, 2 * PI), v = rnd(50, 150); clod(o.x + cos(b) * R * 0.8, o.y + sin(b) * R * 0.8, cos(b) * v, sin(b) * v, rnd(110, 240) * o.power, false, floor(rnd(3, 6))); }
  for (let i = 0; i < 4; i++) { const b = i * PI / 2 + luck(); puff(o.x + cos(b) * R, o.y + sin(b) * R, 0, cos(b) * 80, sin(b) * 80, 2, rnd(4, 6), rnd(0.35, 0.55), 4); }
}
function fill(q, p, col) { let y0 = 1e9, y1 = -1e9; for (const v of p) { y0 = min(y0, v[1]); y1 = max(y1, v[1]); } q.fillStyle = col; for (let y = round(y0); y < y1; y++) { let a = 1e9, b = -1e9; for (let i = 0; i < p.length; i++) { const s = p[i], e = p[(i + 1) % p.length], yy = y + 0.5; if ((s[1] > yy) === (e[1] > yy)) continue; const x = s[0] + (e[0] - s[0]) * (yy - s[1]) / (e[1] - s[1]); a = min(a, x); b = max(b, x); } if (b > a) q.fillRect(round(a), y, max(1, round(b) - round(a)), 1); } }
function shatterGround(o, t, l) {
  const q = o.pic.x, X = DW / 2, Y = DH / 2, P = INK[o.m], up = t < 0.05 ? t / 0.05 : 1 - 0.55 * ease((t - 0.05) / 0.22); q.clearRect(0, 0, DW, DH);
  for (const c of o.cracks) for (let i = 1; i < c.length && i <= t * 160; i++) for (let j = 0; j < 4; j++) { const x = round(X + c[i - 1][0] + (c[i][0] - c[i - 1][0]) * j / 4), y = round(Y + (c[i - 1][1] + (c[i][1] - c[i - 1][1]) * j / 4) * K); q.fillStyle = P[3][l]; q.fillRect(x, y + 1, 1, 1); q.fillStyle = P[0][l]; q.fillRect(x, y, i < 3 ? 2 : 1, 1); }
  const ring = (r, z) => Array.from({ length: 18 }, (_, i) => { const a = i * PI / 9, e = 1 + 0.28 * cos(2 * (a - o.a)) + (hash(i, o.n) - 0.5) * 0.24; return [X + cos(a) * r * e, Y + sin(a) * r * e * K - z]; }); fill(q, ring(o.R * 0.92, 0), P[0][l]); fill(q, ring(o.R * 0.56, -1), P[1][l]);
  for (const v of o.wedges) {
    const z = v.h * up, r = o.R * v.q, at = (a, d, h) => [X + cos(a) * d, Y + sin(a) * d * K - h], mid = (v.a + v.b) / 2;
    fill(q, [at(v.a, v.r, z), at(mid, v.r * v.tip, z), at(v.b, v.r, z), at(v.b, v.r + 1, -1), at(mid, v.r * v.tip + 1, -1), at(v.a, v.r + 1, -1)], P[sin(mid) > 0 ? 1 : 0][l]);
    fill(q, [at(v.a, r, -1), at(mid, r, -1), at(v.b, r, -1), at(v.b, v.r, z), at(mid, v.r * v.tip, z), at(v.a, v.r, z)], TOP[o.m][sin(mid) > 0.1 || cos(mid) > 0.6 ? 0 : 1][l]);
    if (z > 1) { q.fillStyle = P[4][l]; for (let i = 0; i <= 8; i++) { const p = at(v.a + (v.b - v.a) * i / 8, v.r, z); q.fillRect(round(p[0]), round(p[1]), 2, 1); } }
  }
}
function drawDents() {
  for (const o of dents) {
    if (!seen(o.x, o.y, 70)) continue; const t = now - o.t0, l = lit(o.x, o.y); o.pic = o.pic || pane(DW, DH); if (!o.done || o.l !== l) { shatterGround(o, t, l); o.l = l; o.done = t >= 0.32; }
    g.globalAlpha = (t < 0.3 ? 1 : fade(t - 0.3, D.dent - 0.3)) * thin(o); g.drawImage(o.pic, round(o.x - DW / 2), round(o.y * K - DH / 2));
  } g.globalAlpha = 1;
}

/* ---------- 갈라지는 풀. 모두 지난 시간만으로 셈하므로 느린 프레임에서도 값이 튀지 않음 ---------- */
const REACH = 150, WAKE = 400, NOSE = 55, RING = 230, RINGV = 430, LATE = 0.09; /* 옆으로 닿는 거리와 빠르기, 코끝, 울림이 퍼지는 거리와 빠르기, 몸보다 늦는 시간 */
/* 이 자리에 울림이 닿았으면 f(지난 시간, 세기, 울림, 거리) */
function rung(x, y, f) { for (const o of ringing) { const dx = x - o.x, dy = y - o.y; if (abs(dx) > RING || abs(dy) > RING) continue; const d = hypot(dx, dy), a = now - o.t0 - d / RINGV; if (d < RING && a > 0 && a < 0.5) f(a, o.power * (1 - d / RING), o, d); } }
function passed(x, y, f) { for (const r of flowing) { const dx = x - r.x, dy = y - r.y, u = dx * r.c + dy * r.s, v = dy * r.c - dx * r.s, d = abs(v); if (d > REACH || u < -40 || u > r.len + NOSE) continue; const a = now - r.t0 - max(0, u - NOSE) / r.v - d / WAKE - LATE; if (a > 0 && a < 3.2) f(a, (1 - d / REACH) * (r.fast ? 1 : 0.5), v < 0 ? -1 : 1, d, r); } }
/* 풀 한 포기의 [눕힘, 밝기, 들림]. 잔잔하면 null */
export function wash(q) {
  if (!flowing.length && !ringing.length) return null; let b = 0, l = 0, up = 0;
  passed(q.x, q.y, (a, k, side, d, r) => {
    let to = -r.s * side * 0.95 + r.c * 0.75; if (abs(to) < 0.4) to = 0.4 * (sign(to) || 1);
    const rise = cl(a / 0.05), near = cl(1.5 - d / 75), hold = near * (1 - ease((a - 1.1) / 1.6)) * thin(r), swing = exp(-a * 3.4) * cos(a * 11); b += to * 13 * (rise * hold + rise * swing * 0.9 * (1 - near * 0.6)) * (0.45 + 0.55 * k); l += k * rise * (0.75 * exp(-a * 5) + 0.22 * hold);
  });
  rung(q.x, q.y, (a, k, o, d) => { const v = sin(cl(a / 0.36) * PI) * k; b += (q.x - o.x) / (d || 1) * 13 * v; l += v * 0.55; up = max(up, 5 * v); });
  return b || l ? [b * D.sway, round(min(0.9, l) * 2.5) / 2.5, round(up)] : null;
}
/* 풀포기 사이의 잔풀. 평소에는 보이지 않고, 힘이 지나가면 등을 보이며 눕고, 가까운 것은 누운 채로 있다가 천천히 일어섬
   하나씩 그리면 느려서 점을 한 장에 직접 찍어 한 번에 얹음 */
const C = 8, FX = ceil(MW / C), FY = ceil(MH / C), spots = new Float32Array(FX * FY * 2), turf = new Uint8Array(FX * FY), shine = new Uint8Array(FX * FY), when = new Float32Array(FX * FY).fill(-9);
for (let j = 0, i = 0; j < FY; j++) for (let k = 0; k < FX; k++, i++) { const x = spots[i * 2] = (k + hash(k, j + 700)) * C, y = spots[i * 2 + 1] = (j + hash(k + 700, j)) * C; turf[i] = grassy(x, y) ? 1 : 0; }
const sunny = (i, x, y) => { if (now - when[i] > 0.12 || now < when[i]) { when[i] = now + i % 7 * 0.012; shine[i] = lit(x, y); } return shine[i]; };
const BLADE = ['#4c5330', '#a4ab68', '#e4e8ac', '#cfc8a8'].map(c => TONES.map(T => word(c, T) & 0xffffff)), SX = W + 40, SY = H + 40, sheet = pane(SX, SY), pic = sheet.x.createImageData(SX, SY), dots = new Uint32Array(pic.data.buffer), laid = { t: -9, x: 0, y: 0, w: 0, h: 0, sx: 0, sy: 0 };
let sx = 0, sy = 0, shown = 0, was = null;
function stamp(x, y, wide, high, col, a) { x = round(x) - sx; y = round(y) - sy; if (x < 0 || y < 0 || x + wide > SX || y + high > SY) return; const v = (col | (a * 255 | 0) << 24) >>> 0; for (let j = 0; j < high; j++) dots.fill(v, (y + j) * SX + x, (y + j) * SX + x + wide); }
/* 힘이 닿는 칸만 셈하고, 찍은 네모 [왼쪽, 위, 오른쪽, 아래]를 돌려줌 */
function mow() {
  const live = flowing.filter(r => now - r.end < 2.2); if (!live.length && !ringing.length) return null; for (const r of live) r.left = thin(r); let ax = 1e9, ay = 1e9, bx = -1e9, by = -1e9;
  const grow = (x, y, m) => { ax = min(ax, x - m); bx = max(bx, x + m); ay = min(ay, y - m); by = max(by, y + m); }; for (const r of live) { const m = now - r.end > 0.8 ? 88 : REACH; grow(r.x, r.y, m); grow(r.x + r.c * (r.len + NOSE), r.y + r.s * (r.len + NOSE), m); } for (const o of ringing) if (now - o.t0 < RING / RINGV + 0.3) grow(o.x, o.y, min(RING, (now - o.t0) * RINGV + 4));
  const x0 = max(0, floor(sx / C), floor(ax / C)), x1 = min(FX, ceil((sx + SX) / C), ceil(bx / C)), y0 = max(0, floor(sy / K / C), floor(ay / C)), y1 = min(FY, ceil((sy + SY) / K / C), ceil(by / C));
  for (let j = y0; j < y1; j++) for (let k = x0; k < x1; k++) {
    const i = j * FX + k, x = spots[i * 2], y = spots[i * 2 + 1]; let tx = 0, ty = 0, top = 0, rest = 0;
    for (const r of live) {
      const dx = x - r.x, dy = y - r.y, u = dx * r.c + dy * r.s; if (u < -40 || u > r.len + NOSE) continue; const v = dy * r.c - dx * r.s, d = v < 0 ? -v : v; if (d > REACH || d < 13 && u > 0 && u < r.len - 50) continue; /* 골 바닥은 흙이라 건너뜀 */
      const a = now - r.t0 - (u > NOSE ? (u - NOSE) / r.v : 0) - d / WAKE - LATE; if (a <= 0 || a >= 3.2) continue; const p = (1 - d / REACH) * (r.fast ? 1 : 0.5), side = v < 0 ? -1 : 1, c = a < 0.05 ? a / 0.05 : a > 0.8 ? 0 : exp(-(a - 0.05) * 7), n = d > 116 ? 0 : cl(1.45 - d / 80) * (1 - ease((a - 0.5) / 2.3)) * r.left, q = max(c * (0.3 + p), n); if (q < 0.02) continue;
      tx += (-r.s * side + r.c * 0.8) * q; ty += (r.c * side + r.s * 0.8) * q; top = max(top, c * (0.35 + 0.85 * p)); rest = max(rest, n);
    }
    if (ringing.length) rung(x, y, (a, p, o, d) => { const c = sin(cl(a / 0.24) * PI) * p; tx += (x - o.x) / (d || 1) * c * 1.5; ty += (y - o.y) / (d || 1) * c * 1.5; top = max(top, c * 1.25); });
    const q = max(top, rest * 0.42); if (q < 0.16) continue; const l = sunny(i, x, y), n = hypot(tx, ty * K) || 1, c = tx / n, s = ty * K / n, Y = y * K; if (!turf[i]) { if (top > 0.45 && k & 1) stamp(x + c * 6 * top, Y + s * 6 * top, 2, 2, BLADE[3][l], min(0.8, top)); continue; }
    const A = min(1, q * 1.25), L = 3 + 5 * min(1, q); stamp(x, Y + 1, 3, 1, BLADE[0][l], A); for (let z = 0; z < L; z += 2) stamp(x + c * z, Y + s * z, 2, 1, BLADE[1][l], A); if (top > 0.3) { stamp(x + c * L, Y + s * L, 3, top > 0.7 ? 2 : 1, BLADE[2][l], A); stamp(x + c * (L - 2), Y + s * (L - 2), 2, 1, BLADE[2][l], A); }
  }
  return [ax - 24, ay * K - 24, bx + 24, by * K + 24];
}
/* 보스는 땅보다 먼저 만들어지므로, 이번 프레임에 만들지 않았을 때 풀을 다시 셈해 무거운 일이 겹치지 않게 함 */
function drawField() {
  sx = floor(S.cx) - 20; sy = floor(S.cy) - 20; const busy = ringing.length || flowing.some(r => now - r.end < 0.6), free = built === shown; shown = built;
  if (now - laid.t > (busy ? free ? 0.012 : 0.04 : free ? 0.045 : 0.09) || now < laid.t || abs(laid.sx - sx) + abs(laid.sy - sy) > 14) {
    laid.t = now; laid.w = 0; const a = mow(); if (!a) return; const X = max(0, floor(a[0]) - sx), Y = max(0, floor(a[1]) - sy), wide = min(SX, ceil(a[2]) - sx) - X, high = min(SY, ceil(a[3]) - sy) - Y; if (wide <= 0 || high <= 0) { dots.fill(0); return; }
    sheet.x.putImageData(pic, 0, 0, X, Y, wide, high); dots.fill(0); Object.assign(laid, { x: X, y: Y, w: wide, h: high, sx, sy });
  }
  if (laid.w) g.drawImage(sheet, laid.x, laid.y, laid.w, laid.h, laid.sx + laid.x, laid.sy + laid.y, laid.w, laid.h);
}
/* 지나갈 때만 튀어 오르는 잔돌. 땅에 놓인 돌무더기도 조금 들썩임 */
const PEBBLES = []; for (let i = 0; i < 4600; i++) { const x = 60 + hash(i, 171) * (MW - 120), y = 110 + hash(i, 172) * (MH - 170), v = hash(i, 173); if (hash(i, 41) > 0.66 && ROCKS.every(q => gap(q, x, y) > 6)) PEBBLES.push({ x, y, s: v > 0.85 ? 6 : v > 0.5 ? 4 : 3 }); }
const PEB = ['#c6be9c', '#77765f'].map(tint);
function hop(x, y, s) {
  let z = 0; const j = 0.7 + hash(round(x), round(y)) * 0.6, arc = (a, T, h) => a < T ? h * 4 * (a / T) * (1 - a / T) : a < T * 1.55 ? h * 0.8 * ((a - T) / T / 0.55) * (1 - (a - T) / T / 0.55) : 0;
  passed(x, y, (a, k) => { z = max(z, arc(a, 0.42 * j, 46 * k * j - s)); }); rung(x, y, (a, k) => { z = max(z, arc(a, 0.3 * j, 34 * k * j)); }); return z;
}
const moving = () => STAGES.weight && (ringing.length || flowing.some(r => now - r.end < 1.2));
export const jolt = b => moving() ? round(hop(b.x + b.w / 2, b.key(0), 14) * 0.4) : 0;
function drawPebble(p, z) { const l = lit(p.x, p.y), X = round(p.x), Y = round(p.y * K), s = p.s; g.fillStyle = 'rgba(16,24,20,.4)'; g.fillRect(X + 1 + round(z * 0.6), Y - round(z * 0.2), s, 1); g.fillStyle = PEB[1][l]; g.fillRect(X, Y - s + 1 - z, s, s - 1); g.fillStyle = PEB[0][l]; g.fillRect(X, Y - s + 1 - z, s, max(1, s - 2)); }

/* ---------- 층 ---------- */
export function drawWeight() {
  if (!STAGES.weight) return; if (was !== STAGES.light) { was = STAGES.light; laid.t = -9; when.fill(-9); for (const t of trails) { t.done = 0; if (t.pic) t.pic.x.clearRect(0, 0, t.pic.width, t.pic.height); } } /* 빛을 켜거나 끈 순간 다시 칠함 */
  if (flowing.length || ringing.length) drawField(); drawTrenches(); drawDents();
}
export function listWeight(list) { if (!STAGES.weight) return; listLumps(list); if (moving()) for (const p of PEBBLES) if (seen(p.x, p.y, 10)) { const z = round(hop(p.x, p.y, p.s)); if (z > 0) list.push([p.y, () => drawPebble(p, z)]); } }
export function weightReset() { now = 0; runs.length = thuds.length = trails.length = lumps.length = dents.length = 0; flowing = []; ringing = []; w.e = digging = last = null; laid.t = -9; laid.w = 0; when.fill(-9); }
/* 처음 쓸 때 멈칫하지 않게 미리 올려 둠. view/warm.js */
export function warmWeight() { for (const im of [...LUMPS, sheet, ...TRENCH.flat().flatMap(v => [...v.rim, ...v.wall, ...v.bed])]) g.drawImage(im, 0, 0); }
/* 지금 놓인 수와 가장 큰 눕힘. 검사용 */
export const heft = () => ({ runs: runs.length, thuds: thuds.length, segs: trails.reduce((n, t) => n + t.seg.length - t.skip, 0), lumps: lumps.length, dents: dents.length, dug: digging ? digging.n : 0 });
