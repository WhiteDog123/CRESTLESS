/* 싸운 자리에 남는 것(remains 단계). 웨이브 동안에는 큰 껍데기 하나가 검게 식어 풀에 반쯤 묻혀 있고, 웨이브가 끝나면 가라앉아 그을린 자국과 누운 풀만 남아 서서히 아묾
   모두 땅의 층에 그리므로 예고와 적을 가리지 않고, 부딪히지 않음. S.wrecks 는 읽기만 함. 난수를 쓰지 않음. 수치는 data/look.js */
import { hash } from '../art/shapes.js';
import { DATA, H, K, W, g } from '../core/config.js';
import { FOES } from '../core/registry.js';
import { STAGES } from '../core/stages.js';
import { Ruin, S } from '../core/state.js';
import { pane } from '../view/land.js';
import { sunAt } from '../core/sun.js';
import { cl } from './dots.js';
import { grassy } from './ground.js';
import { resting } from './rest.js';
const { sin, cos, hypot, max, min, floor, round, ceil, atan2, PI } = Math, D = DATA.look.remains, TAKE = 1.3; /* TAKE: 조각이 다 내려앉아 이 그림이 이어받는 때 */
const ease = u => { u = cl(u); return u * u * (3 - 2 * u); }, wave = (x, n) => { const a = floor(x), u = ease(x - a); return hash(a, n) + (hash(a + 1, n) - hash(a, n)) * u; };
const sunny = (x, y) => !STAGES.light || sunAt(x, y) ? 1 : 0, read = { willReadFrequently: true };

/* 부서진 자리마다: age 터진 뒤의 시간, over 웨이브가 끝난 뒤의 시간(내려앉은 뒤부터 셈), parts 내려앉은 조각(큰 것부터), soft 풀밭인지 */
const old = [], seen = new WeakMap(); let count = 0;
export const settled = w => { const o = STAGES.remains && seen.get(w); return !!(o && o.parts); }; /* 원래의 잔해 대신 여기서 그림 */

/* ---------- 내려앉은 조각을 한 번만 구움 ---------- */
function settle(o) {
  const w = o.w, list = w.bits.map(p => {
    const q = p.skin || { img: p.img, x: -round(p.w / 2), y: -round(p.h / 2) }, x = round(q.x), y = round(q.y), R = ceil(hypot(max(-x, x + q.img.width), max(-y, y + q.img.height))) + 1, c = pane(R * 2, R * 2, read);
    c.x.translate(R, R); c.x.rotate(round(p.r / (PI / 12)) * PI / 12); c.x.drawImage(q.img, x, y); return trim(c, round(p.x) - R, round(p.y * K - max(p.low || 0, p.z)) - R, p.y);
  });
  if (w.how === 'overload') { const N = w.img.width, c = pane(N, ceil(N * 0.62), read); c.x.drawImage(w.img, 0, 0, N, N * 0.62); list.push(trim(c, w.x - 88, w.y * K - 122 * 0.62, w.y)); }
  o.parts = list.filter(Boolean).sort((a, b) => b.size - a.size); o.parts.forEach((p, i) => { p.i = i; p.soft = grassy(p.x + p.w / 2, p.at); }); o.laid = o.parts.slice().sort((a, b) => a.at - b.at);
}
/* 빈 테두리를 잘라내고, 식은 어두운 그림을 함께 만듦 */
function trim(c, x, y, at) {
  const { width: cw, height: ch } = c, d = c.x.getImageData(0, 0, cw, ch).data; let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1, n = 0;
  for (let Y = 0, i = 3; Y < ch; Y++) for (let X = 0; X < cw; X++, i += 4) if (d[i] > 90) { n++; x0 = min(x0, X); x1 = max(x1, X); y0 = min(y0, Y); y1 = max(y1, Y); }
  if (n < 12) return null; const w = x1 - x0 + 1, h = y1 - y0 + 1, hot = pane(w, h), cold = pane(w, h); hot.x.drawImage(c, -x0, -y0); cold.x.drawImage(c, -x0, -y0);
  cold.x.globalCompositeOperation = 'source-atop'; cold.x.fillStyle = 'rgba(28,28,30,.62)'; cold.x.fillRect(0, 0, w, h); cold.x.fillStyle = 'rgba(16,17,18,.4)'; cold.x.fillRect(0, round(h * 0.55), w, h);
  return { hot, cold, w, h, x: round(x + x0), y: round(y + y0), at, size: n, cut: new Map(), on: (X, Y) => d[((Y + y0) * cw + X + x0) * 4 + 3] > 90 };
}
/* s 만큼 묻힌 모습: 아래가 들쭉날쭉하게 잘리고, 앞에 풀이 몇 가닥 */
const GRASS = [['#3b4326', '#5c6638', '#767d48'], ['#525a31', '#878e50', '#a6ac64']];
function buried(p, s, tone) {
  const key = s * 2 + tone; let c = p.cut.get(key); if (c) return c; if (p.cut.size > 24) p.cut.clear(); c = pane(p.w + 8, p.h + 6); const bed = p.h - s, line = X => bed - round(wave(X / 4, p.w + p.i) * min(4, s * 0.6));
  c.x.drawImage(p.cold, 4, 2 + s); for (let X = 0; X < p.w; X++) c.x.clearRect(X + 4, 2 + s + line(X), 1, p.h);
  if (p.soft && s > 2) for (let X = 0; X < p.w; X += 2) {
    const y = line(X); if (y <= 0 || !p.on(X, y - 1) || hash(X, p.h) < 0.2) continue; const l = 3 + floor(hash(X, p.w) * 6), side = hash(X, 5) < 0.5 ? -1 : 1;
    for (let q = 0; q < l; q++) { c.x.fillStyle = GRASS[tone][q > l * 0.6 ? 2 : q ? 1 : 0]; c.x.fillRect(X + 4 + (q > l * 0.6 ? side : 0), 2 + s + y - q, 1, 1); }
  }
  p.cut.set(key, c); return c;
}
function drawPart(p, sink, cool, fade) {
  const s = min(p.h, round(p.h * sink)), n = p.h - s; if (n <= 1 || fade <= 0) return; g.globalAlpha = fade;
  if (cool < 1) { g.drawImage(p.hot, 0, 0, p.w, n, p.x, p.y + s, p.w, n); g.globalAlpha = fade * cool; g.drawImage(p.cold, 0, 0, p.w, n, p.x, p.y + s, p.w, n); }
  else g.drawImage(buried(p, s, sunny(p.x + p.w / 2, p.at)), p.x - 4, p.y - 2);
  g.globalAlpha = 1;
}

/* ---------- 그을음과 누운 풀. 옅어질 때는 흐려지지 않고 점이 성기어짐 ---------- */
const BW = 140, BH = 90, stains = new Map(), CHAR = [[[30, 30, 28], [48, 47, 43], [66, 64, 56]], [[48, 44, 28], [60, 55, 33], [76, 70, 40]]]; /* 돌바닥, 풀밭 */
/* v 모양 여섯 가지, level 짙기 여덟 단계. 풀밭에서는 둘레에 바깥으로 쓰러진 풀잎 */
function stain(v, level, soft) {
  const key = v + '/' + level + '/' + soft; let c = stains.get(key); if (c) return c; c = pane(BW, BH); const im = c.x.createImageData(BW, BH), P = im.data, C = CHAR[soft ? 1 : 0];
  for (let Y = 0; Y < BH; Y++) for (let X = 0; X < BW; X++) { const x = X - BW / 2, y = (Y - BH / 2) / K, a = atan2(y, x) + PI, d = hypot(x, y) / (26 + 12 * wave(a * 3.5, v)); if (d > 1 || 0.2 + d * 0.55 + hash(X, Y + v * 7) * 0.5 + ((X + Y) & 1) * 0.08 > level / 8 * 1.05) continue; const n = d < 0.4 ? 0 : d < 0.72 ? 1 : 2; P.set(C[n], (Y * BW + X) * 4); P[(Y * BW + X) * 4 + 3] = [165, 145, 120][n]; }
  c.x.putImageData(im, 0, 0);
  if (soft) for (let i = 0; i < 74; i++) {
    if (hash(i, v + 50) > level / 8) continue; const a = (i + hash(i, v)) / 74 * PI * 2, r0 = 17 + 21 * hash(i, v + 20) ** 0.7, l = 5 + 6 * hash(i, v + 30), t = hash(i, v + 40);
    for (let q = 0; q < l; q++) { const r = r0 + q, w = q / l; c.x.fillStyle = w > 0.75 ? '#b9b56e' : w > 0.35 ? t > 0.5 ? '#969555' : '#858849' : '#3d4024'; c.x.fillRect(round(BW / 2 + cos(a) * r), round(BH / 2 + sin(a) * r * K + (w > 0.7 ? 1 : 0)), 1, 1); }
  }
  stains.set(key, c); return c;
}
const heal = o => cl(1 - (o.age - D.hold) / (D.life - D.hold));
function burn(o) { const v = ceil(8 * D.burn ** 0.5 * min(1, 0.35 + o.age / 1.2) * heal(o)); if (v > 0) g.drawImage(stain(o.n % 6, min(8, v), o.soft), round(o.x) - BW / 2, round(o.y * K) - BH / 2); }
/* 풀 한 포기가 눌린 [정도 0~1, 쓰러진 쪽]. 그대로면 null. 눌린 풀은 물결과 바람에도 누워 있음 */
let near = [];
export function pressed(q) {
  let k = 0, side = 1; for (const o of near) { const dx = q.x - o.x, dy = q.y - o.y; if (dx > 50 || dx < -50 || dy > 50 || dy < -50) continue; const v = o.press * cl(1.5 - hypot(dx, dy) / 34); if (v > k) { k = v; side = dx >= 0 ? 1 : -1; } }
  return k < 0.08 ? null : [k, side];
}
/* 눌린 풀의 높이. 키가 커도 짧은 풀만큼 낮게 누움 */
export const lowered = (h, k) => max(4, round(h + (min(h, 7) - h) * k));
/* 풀 한 포기의 높이를 Ruin.TH 를 온 키로 친 점으로. h: 이 풀의 온 키. 그대로면 0. fx/effects.js 의 heightOf 가 부름 */
export const flat = (q, h) => { const o = pressed(q); return o ? lowered(h, o[0]) * Ruin.TH / h : 0; };
export const SINGED = 0.8, BURNT = [[0.36, 0.34, 0.36], [0.72, 0.62, 0.5]]; /* 이만큼 넘게 눌린 풀은 그을린 색: 그늘, 햇볕 */

/* ---------- 땅의 층 ---------- */
export function drawRemains() {
  near = []; if (!STAGES.remains) return;
  const see = (o, x, up, down) => o.x > S.cx - x && o.x < S.cx + W + x && o.y * K > S.cy - up && o.y * K < S.cy + H + down;
  for (const o of old) if (o.age < D.life && see(o, 90, 70, 90)) { burn(o); if (o.soft) { o.press = cl((o.age - 0.05) / 0.35) * ease(heal(o) * 1.25); near.push(o); } }
  old.forEach((o, n) => {
    if (!o.parts || o.gone || !see(o, 160, 120, 120)) return; const a = o.age - TAKE, over = old[n + D.most], cool = cl(a / 2.2); /* over: 이만큼 뒤에 부서진 것이 내려앉으면 물러남 */
    const end = max(o.over < 0 ? 0 : ease((o.over - (o.n % 6) * 0.22) / 2.4), over ? ease((over.age - TAKE - 0.5) / 3) : 0); let any = false;
    for (const p of o.laid) {
      let sink, fade = 1; if (p.i < D.hulls) { sink = D.deep * ease(a / 2.6); sink += (1 - sink) * end; if (!p.soft) fade = 1 - end * 0.4; } else { const u = cl((a - p.i * 0.05) / D.sink); sink = ease(u); if (!p.soft) fade = 1 - u * 0.5; }
      if (sink >= 0.999) continue; any = true;
      if (p.i < D.hulls && !end) { g.fillStyle = `rgba(20,20,16,${0.24 * cl(a)})`; g.beginPath(); g.ellipse(round(p.x + p.w / 2 + 2), p.y + p.h - 1, p.w * 0.48, p.w * 0.48 * K * 0.8, 0, 0, 7); g.fill(); }
      drawPart(p, sink, cool, fade);
    }
    if (!any) o.gone = true;
  });
}
/* 단계를 꺼도 자리와 시간은 계속 적어, 켜는 순간 바로 보임 */
export function remainsStep(dt) {
  for (const w of S.wrecks) if (w.scorch && !seen.has(w) && !FOES[w.kind].heavy) { const o = { w, n: ++count, x: w.x, y: w.y, age: 0, over: -1, parts: null, laid: null, soft: grassy(w.x, w.y), gone: false, press: 0 }; seen.set(w, o); old.push(o); }
  const end = resting(); for (const o of old) { o.age += dt; if (!o.parts) { if (o.age >= TAKE && STAGES.remains) settle(o); } else if (o.over >= 0) o.over += dt; else if (end) o.over = 0; }
  while (old.length && (old.length > 64 || old[0].age > D.life && (old[0].gone || !old[0].parts))) old.shift();
}
export function remainsReset() { old.length = near.length = count = 0; }
/* 지금 남은 수: 자리, 서 있는 껍데기. 검사용 */
export const left = () => ({ spots: old.filter(o => o.age < D.life).length, hulls: old.filter(o => o.parts && !o.gone && o.over < 0).length, list: old });
