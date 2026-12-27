/* 돌진 예고(lane 단계): 빛이 길을 훑고, 조준이 굳는 순간 길 전체가 밝아진 채 기다림. 돌격기와 보스가 함께 씀
   저마다 다른 값은 부품의 beam(e)가 내줌(foes/common.js 의 설명). 길이, 폭, 시간은 규칙의 값 그대로 */
import { CUT, RUT } from '../art/dirt.js';
import { rgb } from '../art/sprite.js';
import { hash } from '../art/shapes.js';
import { DATA, H, K, MH, MW, W, g } from '../core/config.js';
import { FOES } from '../core/registry.js';
import { KIND, S } from '../core/state.js';
import { cl, into, out3 } from './dots.js';
import { beats, clod, from, grassy, luck, press, puff, rnd } from './ground.js';
const { sin, cos, max, min, floor, round, abs, PI } = Math, D = DATA.look.lane;
const C0 = '#fff0dc', C1 = '#ffc58a', C2 = '#ff9640';

/* 겨누는 중이면 그 예고의 값(o), 아니면 null */
const aimOf = e => { const f = FOES[e.kind].beam, o = f && !(e.stun > 0) ? f(e) : null; return o && o.on ? o : null; };
const locked = o => o.t <= o.lock, passed = o => max(0, o.wait - o.t);
/* 한 번에 하나만 가장 밝게: 겨누면 등판이 달아오르고, 빛이 길로 옮겨 가며 가라앉았다가, 돌진하면 다시 밝아짐 */
export function heatOfLane(e) {
  if (e.stun > 0 || e.fly > 0 || e.drop > 0) return 0; const F = KIND[e.kind], o = FOES[e.kind].beam(e);
  if (e.state === 'rush') return cl(D.cool + (F.rushTime - e.t) / 0.08);
  return o.on ? cl(passed(o) / DATA.look.foe.rise) * (1 - (1 - D.cool) * cl((passed(o) - 0.2) / max(0.05, o.wait - o.lock - 0.2))) : 0;
}
/* 길 위의 점: 앞으로 u, 옆으로 v → 화면 자리 */
const spot = (e, u, v) => { const c = cos(e.face), s = sin(e.face); return [e.x + c * u - s * v, (e.y + s * u + c * v) * K]; };
/* 빛의 앞머리가 닿은 거리. 조준이 굳는 순간 끝에 닿음 */
const reach = o => locked(o) ? o.length : min(o.length, max(o.near * 2, o.length * out3(passed(o) / max(0.01, o.wait - o.lock) * 0.92 + 0.08)));
/* 부채꼴로 퍼져 제 폭이 되는 길 */
const wide = (o, u) => o.half * (0.4 + 0.6 * min(1, (u - o.near) / (o.fan - o.near)));
const path = (e, o, a, b) => { const at = [a, ...(a < o.fan && b > o.fan ? [o.fan] : []), b]; return [...at.map(u => spot(e, u, -wide(o, u))), ...at.reverse().map(u => spot(e, u, wide(o, u)))]; };

/* 빛은 점마다 모아 두었다가 한 번에 얹음: MUL 땅을 물들임, ADD 밝힘, TOP 빛의 결과 테두리. 화면에 하나씩 찍으면 느림
   own: 먼저 돌진할 길이 차지한 점. 겹치는 곳에서는 그 빛만 보여, 하얗게 쌓이지 않음 */
const BW = W + 16, BH = H + 16, sheet = () => { const c = Object.assign(document.createElement('canvas'), { width: BW, height: BH }), im = new ImageData(BW, BH); return { c, x: c.getContext('2d'), im, px: new Uint32Array(im.data.buffer) }; };
const MUL = sheet(), ADD = sheet(), TOP = sheet(), own = new Uint8Array(BW * BH), ink = c => { const [r, g, b] = rgb(c); return (255 << 24 | b << 16 | g << 8 | r) >>> 0; };
const [P0, P1, P2, WHITE] = [C0, C1, C2, '#ffffff'].map(ink), TINT = ['#ecc4a4', '#e6aa80'].map(ink); let X0 = 0, Y0 = 0, me = 0, box = null;
/* 칠해도 되는 네모(시트의 점). 보스의 긴 길은 벽과 담 너머의 하늘에 칠하지 않도록 마당 안으로 좁힘 */
const YARD = [26, 56, MW - 26, MH * K - 20], cut = [0, 0, BW, BH], fence = on => { cut[0] = on ? max(0, YARD[0] - X0) : 0; cut[1] = on ? max(0, YARD[1] - Y0) : 0; cut[2] = on ? min(BW, YARD[2] - X0) : BW; cut[3] = on ? min(BH, YARD[3] - Y0) : BH; };
const reachBox = (x0, y0, x1, y1) => { box = box ? [min(box[0], x0), min(box[1], y0), max(box[2], x1), max(box[3], y1)] : [x0, y0, x1, y1]; };
/* 볼록한 면의 점마다 f(자리) */
function area(p, f) {
  const ys = p.map(q => q[1] - Y0), y0 = max(cut[1], round(min(...ys))), y1 = min(cut[3], max(...ys));
  for (let y = y0; y < y1; y++) {
    let a = 1e9, b = -1e9; for (let i = 0; i < p.length; i++) { const s = p[i], e = p[(i + 1) % p.length], yy = y + Y0 + 0.5; if ((s[1] > yy) === (e[1] > yy)) continue; const x = s[0] + (e[0] - s[0]) * (yy - s[1]) / (e[1] - s[1]); a = min(a, x); b = max(b, x); }
    if (b <= a) continue; const l = max(cut[0], round(a) - X0), r = min(cut[2], max(round(a) + 1, round(b)) - X0); if (l >= r) continue; reachBox(l, y, r, y + 1); for (let i = y * BW + l, n = r - l; n > 0; n--, i++) if (!own[i] || own[i] === me) f(i);
  }
}
const light = (r, g, b) => i => { const c = ADD.px[i]; ADD.px[i] = (255 << 24 | min(255, (c >> 16 & 255) + b) << 16 | min(255, (c >> 8 & 255) + g) << 8 | min(255, (c & 255) + r)) >>> 0; };
const shadow = i => { const c = TOP.px[i]; TOP.px[i] = c >>> 24 === 255 ? (255 << 24 | ((c >> 16 & 255) + 8 >> 1) << 16 | ((c >> 8 & 255) + 18 >> 1) << 8 | (c & 255) + 34 >> 1) >>> 0 : 0xb8081222; };
/* 굵기 w의 선. 색이 없으면 그늘 */
function rule(a, b, w, c, down = 0) {
  const n = max(1, round(max(abs(b[0] - a[0]), abs(b[1] - a[1]))));
  for (let k = 0; k <= n; k++) {
    const x = round(a[0] + (b[0] - a[0]) * k / n - (w - 1) / 2) - X0, y = round(a[1] + down + (b[1] - a[1]) * k / n - (w - 1) / 2) - Y0; if (x < cut[0] || y < cut[1] || x + w > cut[2] || y + w > cut[3]) continue; reachBox(x, y, x + w, y + w);
    for (let q = 0; q < w; q++) for (let i = (y + q) * BW + x, m = i + w; i < m; i++) if (!own[i] || own[i] === me) { if (c) TOP.px[i] = c; else shadow(i); }
  }
}
function beam(e, o) {
  const { half, near: from, fan } = o, hold = locked(o), L = o.length, front = reach(o), pop = hold ? cl((o.lock - o.t) / 0.09) : 0, side = (u, v) => spot(e, u, v * wide(o, u)), k = hold ? 0.17 + 0.16 * pop : 0.09, lit = light(255 * k, 112 * k, 32 * k), tint = TINT[hold ? 1 : 0];
  area(path(e, o, from, front), i => { own[i] = me; MUL.px[i] = tint; lit(i); });
  if (!hold) for (const [d, a] of [[120, 0.09], [70, 0.12], [32, 0.19]]) area(path(e, o, max(from, front - d), front), light(255 * a, 140 * a, 56 * a));
  /* 길을 따라 흐르는 빛의 결. 굳으면 멈춤. 넓은 길은 가닥이 많아 촘촘함이 같음 */
  const flow = hold ? 0 : passed(o) * 330, mid = round(half / 4.5);
  for (let i = 0; i <= mid * 2; i++) {
    const v = (i - mid) / (mid + 0.6), long = 26 + hash(i, 1) * 34, gap = 14 + hash(i, 2) * 26;
    for (let u = from + 2 - (long + gap) + (flow + hash(i, 3) * 60) % (long + gap); u < front; u += long + gap) {
      const a = max(from + 2, u), b = min(front - 2, u + long + (hold ? 8 : 0)); if (b - a < 3) continue;
      const near = hold ? 1 : cl(1.1 - (front - b) / 170), c = near > 0.8 ? hash(i, 4) > 0.5 ? P0 : P1 : near > 0.45 ? P1 : P2, m = max(a, min(b, fan)), w = hold && i % 2 ? 2 : 1;
      if (m > a) rule(side(a, v), side(m, v), w, c); if (b > m) rule(side(m, v), side(b, v), w, c);
    }
  }
  for (const s of [-1, 1]) {
    for (const [a, b] of [[from + 2, min(front, fan)], [fan, front]]) if (b > a) { rule(side(a, s), side(b, s), 2, 0, 1); rule(side(a, s), side(b, s), hold ? 2 : 1, hold ? P1 : P2); }
    if (!hold) for (let u = front; u < L; u += 9) rule(spot(e, u, s * half), spot(e, min(L, u + 3), s * half), 2, P2); /* 아직 닿지 않은 곳도 처음부터 보임 */
  }
  rule(spot(e, L, -half), spot(e, L, half), 2, P2); const a = side(front, -1), b = side(front, 1); rule(a, b, 3, 0, 2); rule(a, b, 4, P1); rule(a, b, 2, WHITE);
}
export function drawLanes() {
  const q = S.foes.map(e => [e, aimOf(e)]).filter(q => q[1]).sort((a, b) => a[1].t - b[1].t); if (!q.length) return;
  X0 = floor(S.cx) - 8; Y0 = floor(S.cy) - 8; box = null; q.forEach(([e, o], i) => { me = i + 1; fence(o.yard); beam(e, o); }); if (!box) return;
  const [x, y] = box, w = box[2] - x, h = box[3] - y;
  for (const [o, how] of [[MUL, 'multiply'], [ADD, 'lighter'], [TOP, 'source-over']]) { o.x.putImageData(o.im, 0, 0, x, y, w, h); g.globalCompositeOperation = how; g.drawImage(o.c, x, y, w, h, X0 + x, Y0 + y, w, h); for (let r = y; r < y + h; r++) o.px.fill(0, r * BW + x, r * BW + x + w); }
  g.globalCompositeOperation = 'source-over'; for (let r = y; r < y + h; r++) own.fill(0, r * BW + x, r * BW + x + w);
}
/* 처음 겨눌 때 멈칫하지 않게 한 번씩 그려 둠. view/warm.js */
export function warmLane() { for (const o of [MUL, ADD, TOP]) { o.px[0] = 0x01808080; o.x.putImageData(o.im, 0, 0); o.px[0] = 0; } for (const [o, how] of [[MUL, 'multiply'], [ADD, 'lighter'], [TOP, 'source-over']]) { g.globalCompositeOperation = how; g.drawImage(o.c, 0, 0); } }
/* 세모 하나와 가는 빛살 하나 */
function slab(p, c) {
  const [A, B, C] = p; g.fillStyle = c; g.beginPath();
  for (let y = round(min(A[1], B[1], C[1])), y1 = max(A[1], B[1], C[1]); y < y1; y++) { let a = 1e9, b = -1e9; for (let i = 0; i < 3; i++) { const s = p[i], e = p[(i + 1) % 3], yy = y + 0.5; if ((s[1] > yy) === (e[1] > yy)) continue; const x = s[0] + (e[0] - s[0]) * (yy - s[1]) / (e[1] - s[1]); a = min(a, x); b = max(b, x); } if (b > a) into(round(a), y, max(1, round(b) - round(a)), 1); }
  g.fill();
}
const ray = (a, b, c) => { const n = max(1, round(max(abs(b[0] - a[0]), abs(b[1] - a[1])))); g.fillStyle = c; g.beginPath(); for (let i = 0; i <= n; i++) into(round(a[0] + (b[0] - a[0]) * i / n), round(a[1] + (b[1] - a[1]) * i / n), 1, 1); g.fill(); };
/* 눈에서 땅으로 내려오는 빛. 뒤를 보일 때는 몸 뒤로 감 */
function gaze(e, o) {
  const hold = locked(o), front = reach(o), near = min(front, o.fan), [x, y] = spot(e, 8, 0), eye = [x, y - 39], cone = (u, c) => slab([eye, spot(e, u, -wide(o, u)), spot(e, u, wide(o, u))], c);
  g.globalCompositeOperation = 'lighter'; cone(front, hold ? 'rgba(255,130,50,.1)' : 'rgba(255,130,50,.07)'); cone(near, 'rgba(255,96,24,.2)'); g.globalCompositeOperation = 'source-over';
  for (const [v, a] of [[-0.95, 0.62], [-0.4, 0.42], [0.15, 0.48], [0.6, 0.4], [0.95, 0.62]]) ray(eye, spot(e, near, v * wide(o, near)), `rgba(255,158,88,${a})`);
}
export function listLane(list) { for (const e of S.foes) { const o = aimOf(e); if (o && o.eye) list.push([e.y + (sin(e.face) < -0.25 ? -1 : 1), () => gaze(e, o)]); } }

/* 바퀴가 제자리에서 땅을 파냄. 조준이 굳으면 멈춤 */
const dug = new WeakMap();
export function laneStep() {
  if (S.dead) return; from('lane');
  for (const e of S.foes) { const o = aimOf(e); if (!o || !o.dig || locked(o) || e.fly > 0) continue; let n = (dug.get(e) || 0) + beats * D.dig / 60; for (; n >= 1; n--) dig(e); dug.set(e, n); }
}
function dig(e) {
  const c = cos(e.face), s = sin(e.face), w = rnd(-5, 5), q = rnd(2, 14), x = e.x - c * q - s * w, y = e.y - s * q + c * w, v = rnd(70, 170), a = e.face + PI + rnd(-0.4, 0.4);
  press((grassy(x, y) ? RUT : CUT)[luck() * 4 | 0], x, y, D.life); clod(e.x - c * 14, e.y - s * 14, cos(a) * v, sin(a) * v, rnd(70, 190), false, rnd(2, 4) | 0);
  if (luck() < 0.3) puff(e.x - c * 18, e.y - s * 18, 0, -c * rnd(50, 110), -s * rnd(50, 110), rnd(4, 10), rnd(3.5, 6), rnd(0.35, 0.55), 4);
}
