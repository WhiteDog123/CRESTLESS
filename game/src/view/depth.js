/* 배경의 깊이(비주얼 단계 depth). 자리마다 볼 것은 하나
   가운데는 조용한 흙과 짧은 풀, 벽 밑과 가장자리는 키 큰 풀, 위쪽 끝은 담 너머의 왕궁, 오른쪽 구석은 풀에 묻힌 왕의 석상, 아래쪽 끝은 앞을 스치는 폐허
   낮의 빛 위에서만 보임: light 를 끄면 depth 도 함께 꺼져 옛 그림이 됨. 벽의 자리와 충돌은 그대로이고, 새것은 모두 부딪히지 않는 장식
   땅은 가로 띠로 나누어 보이는 곳부터 굽고, 나머지는 화면이 쉬는 틈에 구움. 난수는 쓰지 않음. 수치는 data/look.js */
import { cl, rgb } from '../art/sprite.js';
import { hash, put } from '../art/shapes.js';
import { Raster, castInto } from '../art/raster.js';
import { FR, HIGH, KINDS, TH, TW, leaves } from '../art/meadow.js';
import { GX, HAZE, HH, KING, back, dith, front, pillar, skyPic, weeds } from '../art/palace.js';
import { DATA, H, K, MH, MW, VH, W, Z, g } from '../core/config.js';
import { FOES } from '../core/registry.js';
import { STAGES, deep } from '../core/stages.js';
import { GROUND, KIND, Ruin, S } from '../core/state.js';
import { F, FS, FW, KX, KYY, ROWS, ST, YAW, closeField, fieldRow, grownRow, lying, n2, openField, ss } from './field.js';
import { heightOf, sway } from '../fx/effects.js';
import { shiftX, shiftY, snapTo } from './brush.js';
import { BURNT, SINGED, pressed } from '../fx/remains.js';
import { buried } from './broken.js';
import { gleam, gustAt, leanOf } from '../fx/wind.js';
import { lampAt } from './lamps.js';
import { DIM, FULL, INK, PH, PW, SHADE, bareProp, faceColor, lazy, pane, shadows, wear } from './land.js';
import { grassFull, grassShade, sky as weather, sunAt } from './sky.js';

const { abs, ceil, cos, floor, hypot, max, min, round, sin } = Math, Q = DATA.look.depth, UP = Q.rise;
const lerp = (a, c, u) => a + (c - a) * u, pal = a => a.map(rgb);
/* ---------- 땅의 색 ---------- */
const LUSH = pal(['#2f3d25', '#3a4a2a', '#475a30', '#566b36']), MID = pal(['#4b5a30', '#586836', '#66753d', '#748246']), DRY = pal(['#7a7548', '#878053', '#948b5d', '#a09669']), SOIL = pal(['#7a7050', '#867b59', '#928764']), QUIET = rgb('#7f7b50'), SLAB = rgb('#828069');
const to = (c, q, z = 1) => { for (let k = 0; k < 3; k++) c[k] = q[k] * z; };
const isGreen = c => c[2] < c[0] * 0.72;
/* 담과 벽: 담쟁이 */
function wallColor(x, Y, y, c) {
  if (Y < 26 || x < 26 || x >= PW - 26 || Y >= PH - 20) { if (Y < 26) return; const v = n2(x / 13, Y / 9) * 0.7 + n2(x / 4, Y / 4) * 0.3; if (v > 0.5) to(c, LUSH[min(3, floor((v - 0.5) * 9 + dith(x, Y)))]); return; }
  const v = n2(x / 9, 3) * 0.62 + n2(x / 3, Y / 12) * 0.38; if (v > 0.42 + (Y - 26) / 100) to(c, LUSH[v > 0.72 ? 3 : v > 0.58 ? 2 : 1], (x + Y * 2 & 3) ? 1 : 0.76);
}
/* d 무성함, calm 가운데, worn 닳음. 가운데로 갈수록 흙과 풀의 차이를 줄여 조용하게 */
function floorColor(x, Y, y, c, lush, calm, worn) {
  const green = isGreen(c), dot = dith(x, Y) - 0.5, d = lush + dot * 0.1, fine = hash(x >> 1, Y) * 0.35 + n2(x / 7, y / 9) * 0.65, t = min(3, floor(fine * 4));
  if (!green) { const v = d * 0.9 + n2(x / 11, y / 11) * 0.42; if (c[0] < 84 && d > 0.12 || v > 0.86) to(c, LUSH[t]); else if (v > 0.8) to(c, c, 0.72); } /* 돌 틈과 돌 위로 번진 풀 */
  else {
    let q = MID[t]; if (d > 0.62) q = LUSH[t]; else if (d > 0.5) q = LUSH[max(0, t - 1)]; /* 무리의 가장자리는 어둡게 */
    else if (d < 0.3) { const w = worn + dot * 0.06; if (w > 0.63) q = SOIL[min(2, floor(fine * 3))]; else if (w > 0.49) q = DRY[t]; }
    to(c, q);
  }
  if (calm > 0 && lush < 0.5) { const q = green ? QUIET : SLAB, u = calm * (green ? 0.52 : 0.34) * ss(0.5, 0.3, lush); for (let k = 0; k < 3; k++) c[k] = lerp(c[k], q[k], u); }
}

/* 땅에 굽는 풀 한 포기. 띠 [a, b) 에 드는 줄만 */
function stamp(q, A, a, b) {
  const L = leaves(), fr = 3 + floor(hash(q.x | 0, q.Y) * 3), X = round(q.x) - 20, T = q.Y - TH + 1, mask = A.mask;
  for (let y = max(0, a - T, 56 - T), e = min(TH, b - T, PH - 20 - T); y < e; y++) for (let x = 0, s = ((q.k * TH + y) * TW * FR + fr * TW) * 4; x < TW; x++, s += 4) {
    if (!L[s + 3]) continue; const px = X + x; if (px < 26 || px >= PW - 26) continue; const j = ((T + y - a) * PW + px) * 4, sh = mask[(T + y) * PW + px];
    for (let k = 0; k < 3; k++) { const v = L[s + k] * 0.9; A.D[j + k] = v * SHADE[k]; A.F[j + k] = v * (sh ? SHADE[k] : FULL[k]); A.P[j + k] = v * 1.6; }
  }
}

/* ---------- 석상: 낮게 묻히고 이끼 낀 돌. 그림자는 마스크에 더함 ---------- */
const RW = 520, RH = 360; let king = null;
function carve(mask) {
  const R = Raster(RW, RH), parts = put(KING.map(p => ({ ...p, z: p.z - (p.x < -58 ? 2 : 7) }))), X = round(KX) - 260, Y = round(KYY * K) - 200, cast = new Uint8Array(RW * RH);
  R.clear(); R.add(parts, 260, 200 / K, YAW); const im = R.finish(faceColor, { ink: INK, dim: DIM })[0].data, was = mask.slice(); castInto(cast, RW, RH, parts, 260, 200 / K, YAW, DATA.look.sky.long);
  let y0 = RH, y1 = 0; for (let y = 0, q = 0; y < RH; y++) for (let x = 0; x < RW; x++, q++) { const a = X + x, c = Y + y; if (a < 0 || c < 0 || a >= PW || c >= PH) continue; if (im[q * 4 + 3]) { y0 = min(y0, y); y1 = max(y1, y); } else if (cast[q]) mask[c * PW + a] = 1; }
  king = { im, was, X, Y, y0, y1 };
}
function layKing(A, a, b) {
  const { im, was, X, Y, y0, y1 } = king; for (let y = max(y0, a - Y); y <= y1 && Y + y < b; y++) for (let x = 0; x < RW; x++) {
    const s = (y * RW + x) * 4, px = X + x, c = Y + y; if (!im[s + 3] || px < 0 || px >= PW) continue; const j = ((c - a) * PW + px) * 4, v = n2(px / 13 + 7, c / 9) * 0.65 + n2(px / 4, c / 3) * 0.35, moss = v > (lying(px, c / K)[0] < -62 ? 0.74 : 0.56), sh = was[c * PW + px];
    for (let k = 0; k < 3; k++) { const f = im[s + k] * (moss ? [0.5, 0.6, 0.42][k] : [0.76, 0.76, 0.74][k]), z = f * SHADE[k] / FULL[k] * 1.1; A.D[j + k] = z; A.F[j + k] = sh ? z : f; }
  }
}

/* ---------- 땅을 띠로 구움 ---------- */
const BH = 24, BANDS = ceil(PH / BH); let L = null; const cooked = new Uint8Array(BANDS);
function band(n) {
  if (cooked[n]) return; cooked[n] = 1; const a = n * BH, b = min(PH, a + BH), make = () => new ImageData(PW, b - a), full = make(), dim = make(), grey = make(), A = { F: full.data, D: dim.data, P: grey.data, mask: L.base }, B = GROUND.bare.data, c = [0, 0, 0], { room, calm, lush, worn } = F;
  for (let Y = a, j = 0; Y < b; Y++) {
    const y = Y / K, r = floor(Y / FS), v = Y / FS - r, r0 = r * FW, r1 = r0 + FW; fieldRow(r); fieldRow(r + 1);
    for (let x = 0; x < PW; x++, j += 4) {
      const i = Y * PW + x, m = floor(x / FS), u = x / FS - m, p = r0 + m, q = r1 + m, at = M => (M[p] + (M[p + 1] - M[p]) * u) * (1 - v) + (M[q] + (M[q + 1] - M[q]) * u) * v;
      c[0] = B[i * 4]; c[1] = B[i * 4 + 1]; c[2] = B[i * 4 + 2]; if (Y < 56 || x < 26 || x >= PW - 26 || Y >= PH - 20) wallColor(x, Y, y, c); else floorColor(x, Y, y, c, at(lush), at(calm), at(worn));
      const d = Y > 40 && x > 8 && x < PW - 8 ? at(room) : 99, o = d < 24 ? 1 - (1 - max(0, d) / 24) * 0.34 : 1, tone = (c[0] * 0.35 + c[1] * 0.5 + c[2] * 0.15) * 1.08, sh = L.base[i];
      for (let k = 0; k < 3; k++) { const w = c[k]; A.D[j + k] = w * SHADE[k] * o; A.F[j + k] = sh ? A.D[j + k] : w * FULL[k] * (1 - (1 - o) * 0.5); A.P[j + k] = (w + (tone - w) * 0.72) * 2; }
      A.F[j + 3] = A.D[j + 3] = A.P[j + 3] = 255;
    }
  }
  layKing(A, a, b);
  for (let r = max(0, floor((a / K - 98) / ST) - 2), e = min(ROWS - 1, ceil(((b + TH) / K - 98) / ST)); r <= e; r++) for (const q of grownRow(r)[1]) if (q.Y >= a && q.Y - TH < b) stamp(q, A, a, b);
  if (a < 252) mist(A, a, b);
  L.raw.set(dim.data, a * PW * 4); L.lit.x.putImageData(full, 0, a); L.off.x.putImageData(dim, 0, a); L.plain.x.putImageData(grey, 0, a);
}
const fog = (x, Y) => { const v = ss(420, 60, Y / K) * Q.fog + (dith(x, Y) - 0.5) * 0.07; return v > 0.06 ? round(v * 9) / 9 : 0; };
/* 위로 갈수록 안개. 담의 윗줄은 무너져 너머가 보임 */
function mist({ F, D, P }, a, b) {
  for (let Y = a, j = 0; Y < b; Y++) for (let x = 0; x < PW; x++, j += 4) {
    const q = fog(x, Y); if (q) for (let k = 0; k < 3; k++) { F[j + k] = lerp(F[j + k], HAZE[k], q); D[j + k] = lerp(D[j + k], HAZE[k] * 0.84, q); }
    if (Y < 26) { const cut = n2(x / 60, 40) * 26 + hash(floor(x / 13), 3) * 9 - 11; if (Y < cut) F[j + 3] = D[j + 3] = P[j + 3] = 0; else if (Y < cut + 2) for (let k = 0; k < 3; k++) F[j + k] *= 1.12; }
  }
}
/* 벽마다 담쟁이를 올리고, 위쪽의 벽은 안개에 묻음. 등불을 받는 그림은 그대로 */
const IVY = [[52, 66, 44], [74, 92, 50], [101, 122, 60], [138, 156, 78]];
function dress(i, parts, scratch) {
  const [day, near, far] = bareProp(i, parts), p = Ruin.props[i], w = day.width, hh = day.height, im = day.x.getImageData(0, 0, w, hh), A = im.data, out = pane(w, hh), e = ss(430, 60, p.model.at[1]) * 0.78;
  for (let x = 0; x < w; x++) {
    let end = -1; for (let y = hh - 1; y >= 0; y--) if (A[(y * w + x) * 4 + 3]) { end = y; break; }
    for (let y = 0; y <= end; y++) {
      const j = (y * w + x) * 4, X = p.x + x, Y = p.y + y; if (!A[j + 3]) continue; const m = A[j] * 0.4 + A[j + 1] * 0.5 + A[j + 2] * 0.1; if (m < 34 || n2(X / 15 + 50, Y / 20) * 0.62 + n2(X / 4, Y / 4) * 0.38 < 0.44 + (end - y) / 300) continue;
      const q = IVY[max(0, min(3, floor(m / 58 - 0.5 + n2(X / 3, Y / 2 + 40) * 1.7)))]; for (let k = 0; k < 3; k++) A[j + k] = q[k];
    }
  }
  if (scratch) scratch(A);
  if (e > 0.02) for (let j = 0; j < A.length; j += 4) if (A[j + 3]) for (let k = 0; k < 3; k++) A[j + k] = lerp(A[j + k], HAZE[k], e);
  out.x.putImageData(im, 0, 0); return [out, near, far];
}

/* ---------- 준비: 켜져 있는 쪽의 그림만 만듦 ---------- */
let was = false, waiting = null;
/* 켜거나 끈 순간이면 true. view/light.js 가 그리기 전에 부름. 보이는 띠가 없으면 그 자리에서 구움 */
export function readyDepth() {
  const on = deep(), turned = on !== was;
  if (turned) { was = on; if (on && !L) open(); wear(on ? L : null); if (!on) waiting = null; else if (!waiting) rest(); }
  if (on) for (let n = max(0, floor((S.cy - 24) / BH)), e = min(BANDS - 1, floor((S.cy + H + 24) / BH)); n <= e; n++) band(n);
  return turned;
}
function open() {
  openField(); const mask = shadows().slice(); carve(mask); L = { lit: pane(PW, PH), off: pane(PW, PH), plain: pane(PW, PH), mask, base: mask, raw: new Uint8ClampedArray(PW * PH * 4), haze: HAZE, fog, make: dress, cook: (a, b) => { for (let n = floor(a / BH); n <= min(BANDS - 1, floor(b / BH)); n++) band(n); }, props: lazy(Ruin.props.length, dress) };
}
/* 나머지는 화면이 쉬는 틈에 하나씩. 바쁘면 0.06초에 하나 */
const idle = window.requestIdleCallback ? f => requestIdleCallback(f, { timeout: 60 }) : f => setTimeout(() => f({ timeRemaining: () => 0 }), 30);
function* chores() {
  const at = floor((S.cy + VH / 2) / BH); for (let n = 1; n < BANDS; n++) for (const b of [at - n, at + n]) if (b >= 0 && b < BANDS && !cooked[b]) { band(b); yield; }
  closeField(); king = null; for (let i = 0; i < ROWS; i++) if (grownRow(i, true)) yield;
  for (let i = 0; i < Ruin.props.length; i++) { L.props[i]; yield; } for (const f of [sky, rear, gate, ...posts]) { f(); yield; }
}
function rest() { const list = waiting = chores(), go = d => { if (waiting !== list) return; do if (list.next().done) { waiting = done; return; } while (d.timeRemaining() > 9); idle(go); }; idle(go); }
const done = {}, once = f => { let v = null; return () => v || (v = f()); };
/* 다 구웠는지. 검사용 */
export const settled = () => waiting === done, settle = () => { if (waiting && waiting !== done) { for (const _ of waiting); waiting = done; } };

/* ---------- 흔들리는 풀. 색은 네 번에 한 번씩 번갈아 정하고, 짧은 풀은 누구도 가리지 않으므로 차례를 세우지 않고 바로 그림 ---------- */
const tints = new Map(); let beat = 0, last = 0;
export function tint(c) {
  const a = round(min(2, c[0]) * 14), b = round(min(2, c[1]) * 14), d = round(min(2, c[2]) * 14), key = a << 16 | b << 8 | d; let s = tints.get(key); if (s) return s; if (tints.size >= 90) tints.clear();
  const A = leaves(), im = new ImageData(TW * FR, TH * KINDS), D = im.data; for (let i = 0; i < D.length; i += 4) if (A[i + 3]) { D[i] = A[i] * a / 14; D[i + 1] = A[i + 1] * b / 14; D[i + 2] = A[i + 2] * d / 14; D[i + 3] = 255; }
  s = pane(im.width, im.height); s.x.putImageData(im, 0, 0); tints.set(key, s); return s;
}
/* 돌진 예고가 놓인 길: 방향과 거리와 너비의 반. 없으면 null */
const WARN = ['wind', 'aim', 'still', 'rush'];
const laneOf = e => { if (!WARN.includes(e.state) || e.stun > 0 || e.drop > 0) return null; const k = KIND[e.kind], big = FOES[e.kind].heavy, far = big ? 1300 : k.rushSpeed ? k.rushSpeed * k.rushTime + 20 : 0; return far ? { x: e.x, y: e.y, c: cos(e.face), s: sin(e.face), far, wide: big ? 48 : 30 } : null; };
const inLane = (o, x, y) => { const dx = x - o.x, dy = y - o.y, u = dx * o.c + dy * o.s; return u > -20 && u < o.far && abs(dy * o.c - dx * o.s) < o.wide; };
export function drawMeadow(list) {
  const X0 = S.cx - 24, X1 = S.cx + W + 24, Y0 = S.cy - 6, Y1 = S.cy + VH + 34, gone = min(0.05, max(0, S.t - last)), soft = min(1, gone * 3), quick = min(1, gone * 26), windy = min(1, gone * 11), press = min(1, gone * 14), lanes = S.foes.map(laneOf).filter(Boolean); last = S.t; beat++;
  const live = [...S.foes.filter(e => !(e.drop > 0)), S].map(o => ({ x: o.x, y: o.y, r: o === S && S.boost ? 46 : 30, side: o === S ? 26 : max(26, KIND[o.kind].r + 8) }));
  for (let i = max(0, floor((Y0 / K - 98) / ST) - 1), e = min(ROWS - 1, floor((Y1 / K - 98) / ST) + 1); i <= e; i++) for (const q of grownRow(i)[0]) {
    if (q.x < X0 || q.x > X1 || q.Y < Y0 || q.Y > Y1 || buried(q)) continue; const tall = q.k > 2, fresh = beat - q.seen !== 1 || !q.im; q.seen = beat; let goal = 1.2 * sin(S.t * 1.7 + q.x * 0.03 + q.y * 0.02), f = soft, down = 0, gust = 0; if (STAGES.wind) { gust = gustAt(q.x, q.y); goal = leanOf(q, gust); f = windy; }
    for (const o of live) { const dx = q.x - o.x, dy = q.y - o.y; if (dx > 52 || dx < -52 || dy > 52 || dy < -52) continue; const d = hypot(dx, dy); if (d < o.r) { goal = (dx >= 0 ? 1 : -1) * 8 * (1 - d / o.r * 0.5); f = quick; } if (tall && dy > -8 && abs(dx) < o.side) down = 1; } /* 앞을 가리는 키 큰 풀은 눌림 */
    if (tall && !down) for (const o of lanes) if (inLane(o, q.x, q.y)) { down = 1; break; }
    q.bx += (goal - q.bx) * f; if (down || q.low > 0.01) q.low += (down - q.low) * press; const w = sway(q), glow = w ? w[1] : 0, bright = gust && gleam(q, gust);
    if (fresh || (beat + q.n) % 4 === 0 || glow + bright !== q.glow) {
      q.glow = glow + bright; q.sun = sunAt(q.x, q.y); const c = q.sun ? grassFull : grassShade, l = lampAt(q.x, q.y), k = 1 + round(glow * 5) / 5 + bright, m = l ? max(l[0], l[1], l[2]) : 0; let r = c[0] * k, s = c[1] * k, t = c[2] * k;
      if (m > 0.07) { const n = (m < 0.16 ? 0.1 : m < 0.32 ? 0.23 : m < 0.6 ? 0.45 : 0.8) * 1.9 / 3; r += round(l[0] / m * 3) * n; s += round(l[1] / m * 3) * n; t += round(l[2] / m * 3) * n; } q.im = tint([r, s, t]);
    }
    const cut = heightOf(q, HIGH[q.k]); let h = HIGH[q.k]; if (cut) h = max(3, round(h * cut / Ruin.TH)); if (q.low > 0.05) h = max(6, round(h * (1 - q.low * 0.55))); if (h > TH) h = TH;
    let im = q.im, bend = q.bx + (w ? w[0] : 0); const lie = pressed(q); if (lie) { const [k, side] = lie; bend = bend * (1 - k) + side * 8 * k; if (k > SINGED) im = tint(BURNT[q.sun ? 1 : 0]); } /* 터진 자리에 눌린 풀 */
    const sx = max(0, min(FR - 1, round(bend / 2) + 4)) * TW + 4, sy = (q.k + 1) * TH - h, x = round(q.x) - 16, y = q.Y - h + 1 - (w ? w[2] || 0 : 0);
    if (tall) list.push([q.y, () => g.drawImage(im, sx, sy, 32, h, x, y, 32, h)]); else g.drawImage(im, sx, sy, 32, h, x, y, 32, h);
  }
}

/* ---------- 담 너머의 왕궁. 위로 올라가야 보임 ---------- */
const left = shiftX, top = shiftY; /* 화면의 왼쪽 위가 놓인 자리. draw() 가 화면을 옮기는 거리와 같음 */
const sky = once(() => skyPic(W + 48)), rear = once(back), gate = once(front);
/* 카메라의 위쪽 한계(0)를 담 너머까지 넓힘. play/step.js 의 camera 가 부름 */
export const over = cy => cy > 0 || !deep() ? cy : max(-UP, min(cy, S.fy * K - Z + S.oy - VH / 2));
export function drawFar() { /* 담보다 느리게 내려앉음 */
  if (S.cy >= 0) return; const X = left(), Y = top(), sink = (f, o) => snapTo(o + (Y + UP) * (1 - f)), slip = (o, f) => snapTo(X - o - (S.cx - (MW - W) / 2) * f);
  g.drawImage(sky(), X - 24, Y - 24); g.drawImage(rear(), slip(280, 0.24), sink(0.24, 4) - HH); g.drawImage(gate(), slip(GX - 340, 0.46), sink(0.46, 12) - HH);
  if (weather.storm > 0.01) { g.globalAlpha = weather.storm * Q.gloom; g.fillStyle = '#39464a'; g.fillRect(X - 24, Y - 24, W + 48, HH); g.globalAlpha = 1; } /* 먹구름이 끼면 하늘과 왕궁도 어두워짐 */
}

/* ---------- 앞을 스치는 폐허. 아래쪽 끝에서만 솟고, 적과 예고와 탄과 기사를 가리면 비침 ---------- */
const cool = f => { const c = faceColor(f), v = (c[0] * 0.4 + c[1] * 0.45 + c[2] * 0.15) / 255; return [30 + v * 46, 38 + v * 46, 42 + v * 34]; };
function post(n, seed, yaw) {
  const R = Raster(RW, RH); R.clear(); R.add(put(pillar(n, seed)), 260, 300 / K, yaw); const im = R.finish(cool, { ink: INK, dim: DIM })[0], D = im.data; let x0 = RW, x1 = 0, y0 = RH, y1 = 0;
  for (let y = 0; y < RH; y++) for (let x = 0; x < RW; x++) if (D[(y * RW + x) * 4 + 3]) { x0 = min(x0, x); x1 = max(x1, x); y0 = min(y0, y); y1 = max(y1, y); }
  const o = pane(x1 - x0 + 1, y1 - y0 + 1); o.x.putImageData(im, -x0, -y0); return o;
}
const posts = [once(() => post(3, 2, 0.2)), once(() => weeds(3)), once(() => post(2, 7, 0.5)), once(() => weeds(8))], [PACE, STEP, THIN] = Q.near, near = []; let nearT = 0;
for (let u = 90, i = 0; u < W + (MW - W) * PACE + 60; i++, u += STEP + hash(i, 4) * 90) near.push({ u, im: posts[i % 4], n: i, a: 1 });
export function drawNear() {
  const EDGE = MH * K - VH, lift = ss(EDGE - 96, EDGE - 6, S.cy), dt = min(0.05, max(0, S.t - nearT)); nearT = S.t; if (lift < 0.01) return; const X0 = left(), Y0 = top(), lanes = S.foes.map(laneOf).filter(Boolean);
  for (const o of near) {
    const im = o.im(), mid = o.u - S.cx * PACE, x = mid - im.width / 2; if (x > W + 20 || x + im.width < -20) { o.a = 1; continue; }
    const high = 16 + 170 * cl(abs(mid - W / 2) / (W / 2)) ** 2.4, y = VH + 44 - min(im.height, high + 44) + 9 * sin(S.cy * 0.011 + o.n) + 190 * (1 - lift); /* 가운데로 올수록 낮게 가라앉음 */
    const l = x + S.cx, r = l + im.width, t = y + S.cy, hit = (X, Y, w, h) => X + w > l && X - w < r && Y * K + 6 > t && Y * K - h < S.cy + VH, way = q => { for (let d = 0; d < q.far; d += 30) if (hit(q.x + q.c * d, q.y + q.s * d, q.wide * 0.8, 0)) return true; return false; };
    const busy = S.scene || hit(S.x, S.y, 22, 60) || S.shots.some(b => hit(b.x, b.y, 12, 34)) || S.foes.some(e => !(e.drop > 0) && hit(e.x, e.y, KIND[e.kind].r + 12, 70)) || lanes.some(way);
    o.a += ((busy ? THIN : 1) - o.a) * min(1, dt * 11); g.globalAlpha = round(o.a * 12) / 12; g.drawImage(im, snapTo(X0 + x), snapTo(Y0 + y)); g.globalAlpha = 1;
  }
}
/* 처음 그릴 때 멈칫하지 않게 미리 만들어 둘 색: 햇볕과 그늘 */
export function warmMeadow() { for (const c of [grassFull, grassShade]) for (let k = 4; k <= 8; k++) tint(c.map(v => v * k / 5)); }
