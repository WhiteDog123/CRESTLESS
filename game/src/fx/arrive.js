/* 적의 착지. 점점 빨라지며 내리꽂히고, 닿은 자리의 땅이 파이며 흙이 한 번 솟고, 둘레의 풀이 바깥으로 누웠다가 일어섬
   적이 한 일을 보고 그리기만 함. 떨어지는 때와 닿는 때, S 의 값은 그대로. 몸의 자세는 art/settle.js, 적마다 다른 값은 부품의 settle 과 crater. 수치는 data/look.js */
import { OVER } from '../art/settle.js';
import { hash, noise, pane } from '../art/shapes.js';
import { rgb } from '../art/sprite.js';
import { DATA, H, K, W, g } from '../core/config.js';
import { FOES } from '../core/registry.js';
import { STAGES } from '../core/stages.js';
import { Ruin, S } from '../core/state.js';
import { sunAt } from '../core/sun.js';
import { cl, out3, pic, px } from './dots.js';
import { clod, from, grassy, luck, puff, rnd } from './ground.js';
const { sin, cos, hypot, max, min, floor, ceil, round, abs, atan2, PI } = Math, D = DATA.look.arrive, SKY = DATA.look.sky, SMALL = 29;
const smooth = u => { u = cl(u); return u * u * (3 - 2 * u); }, mix = (a, b, u) => a + (b - a) * u;
/* 땅의 한 점: 0 그늘, 1 햇볕, 2 빛의 단계를 껐을 때 */
const TONES = [SKY.shade, SKY.shade.map((v, i) => min(1.12, v + SKY.sun[i])), [1, 1, 1]], lit = (x, y) => STAGES.light ? sunAt(x, y) : 2;

/* ---------- 언제 닿는지 지켜봄 ---------- */
/* falls: 적마다 { top 떨어지기 시작할 때의 남은 시간, t 닿은 뒤의 초(떨어지는 중은 음수), at 닿은 자리, face 닿을 때 보던 쪽 } */
const falls = new WeakMap(), pits = [];
export function arriveStep(dt) {
  let n = 0; for (const o of pits) if ((o.t += dt) < D.life) pits[n++] = o; pits.length = n; if (S.dead) return;
  for (const e of S.foes) {
    let o = falls.get(e); if (e.drop > 0) { if (!o) falls.set(e, o = { top: e.drop, q: D, settle: FOES[e.kind].settle }); o.t = -e.drop; o.at = [e.x, e.y]; o.face = e.face; }
    else if (o && o.t < 0) { o.t = 0; o.at = [e.x, e.y]; o.face = e.face; if (e.hp > 0) hitGround(e); }
    else if (o && o.t < OVER) o.t += dt;
  }
}
/* 지금 내려앉는 중이면 자세에 넘길 값, 아니면 null */
export function landingOf(e) { const o = falls.get(e); if (!o || !o.settle || o.t >= OVER || !(e.drop > 0) && o.t < 0) return null; if (e.drop > 0) o.t = -e.drop; return o; }
/* 떨어지는 높이를 남은 시간으로. 처음과 끝은 그대로이고 점점 빨라짐 */
export function fallOf(e) { const o = falls.get(e), top = o ? o.top : e.drop, s = 1 - e.drop / top; return top * (1 - s * s); }
export function arriveReset() { pits.length = 0; }
/* 지금 놓인 파인 자리. 검사용 */
export const craters = () => pits;

/* ---------- 닿는 순간 ---------- */
function hitGround(e) {
  const R = FOES[e.kind].crater || SMALL, k = R / 37; from('arrive');
  pits.push({ x: e.x, y: e.y, t: 0, m: STAGES.depth || grassy(e.x, e.y) ? 0 : 1, /* 배경 단계에서는 돌길도 흙에 덮여 있음 */ R, v: floor(luck() * 3), n: floor(luck() * 99) });
  for (let i = 0; i < D.dirt; i++) { const a = i / D.dirt * 2 * PI + rnd(-0.12, 0.12), v = rnd(50, 150); clod(e.x + cos(a) * 26 * k, e.y + sin(a) * 26 * k, cos(a) * v, sin(a) * v, rnd(150, 310), false, floor(rnd(2, 5))); }
  for (let i = 0; i < D.dust; i++) { const a = i / D.dust * 2 * PI + rnd(-0.2, 0.2), v = rnd(120, 170); puff(e.x + cos(a) * 30, e.y + sin(a) * 30, 0, cos(a) * v, sin(a) * v, 4, rnd(4, 6.5), rnd(0.3, 0.5), 4.6); }
}

/* ---------- 파인 자리: 가운데는 움푹, 둘레는 밀려 올라온 흙, 그 바깥은 바깥으로 누운 풀 ---------- */
const PW = 176, PH = 112, SOIL = [['#241c11', '#3f3421', '#5f5133', '#8a7850', '#b09d6c'], ['#2c2c29', '#56554b', '#7d7a68', '#a6a08a', '#cdc7b0']], LEAF = [['#66713f', '#7c8850', '#929d62', '#abb47c'], ['#8b8672', '#9d9782', '#aea892', '#c0baa4']];
function bake(m, R, v, tone) {
  const c = pane(PW, PH), x2 = c.getContext('2d'), im = x2.createImageData(PW, PH), P = new Uint32Array(im.data.buffer), pack = q => { const [r, a, b] = rgb(q).map((t, i) => min(255, t * tone[i]) | 0); return (255 << 24 | b << 16 | a << 8 | r) >>> 0; }, so = SOIL[m].map(pack), le = LEAF[m].map(pack), X = PW / 2, Y = PH / 2;
  const set = (x, y, q) => { x = round(x); y = round(y); if (x >= 0 && y >= 0 && x < PW && y < PH) P[y * PW + x] = q; }, n = round(R * 5 + 25);
  for (let i = 0; i < n; i++) { const a = i * 2.39996 + hash(i, v) * 0.6, q = R * (1.4 - 0.5 * (i / n)) + hash(i, v + 9) * 9 - 3, l = (m ? 4 : 7) + hash(i, v + 5) * (m ? 4 : 9), w = m ? 1 : 2; for (let k = 0; k < l; k++) { const r = q + k - l * 0.4, x = X + cos(a) * r, y = Y + sin(a) * r * K, col = le[k > l * 0.72 ? 3 : k > l * 0.4 ? 2 : k > 2 ? 1 : 0]; for (let j = 0; j < w; j++) set(x, y + j, col); if (!m && k < l * 0.6 && hash(i, 77) > 0.6) set(x, y + w, so[2]); } }
  for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) {
    const dx = x + 0.5 - X, dy = (y + 0.5 - Y) / K, a = atan2(dy, dx), r = hypot(dx, dy) / R + (noise(a * 2.6 + 9, v + 3) - 0.5) * 0.3 + (hash(x >> 1, y + v) - 0.5) * 0.05; if (r > 1.06) continue;
    const sun = -cos(a) * 0.75 - sin(a) * 0.5; /* 해는 왼쪽 위. 안쪽 벽은 반대로 받음 */
    P[y * PW + x] = r > 0.8 ? so[sun > 0.25 ? 4 : sun > -0.35 ? 3 : 2] : r > 0.42 ? so[sun < -0.4 ? 3 : sun < 0.2 ? 1 : 0] : so[hash(x >> 1, y >> 1) > 0.75 ? 2 : 1];
  }
  x2.putImageData(im, 0, 0); return c;
}
const baked = new Map(), pitOf = (m, R, v, l) => { const id = [m, R, v, l].join(); let im = baked.get(id); if (!im) baked.set(id, im = bake(m, R, v, TONES[l])); return im; };
const seen = (o, m) => o.x > S.cx - m && o.x < S.cx + W + m && o.y * K > S.cy - m && o.y * K < S.cy + H + m;
export function drawArrive() {
  for (const o of pits) {
    if (!seen(o, 100)) continue; const im = pitOf(o.m, o.R, o.v, lit(o.x, o.y)), x = round(o.x) - PW / 2, y = round(o.y * K) - PH / 2, u = out3(o.t / 0.14); g.globalAlpha = ceil(cl((D.life - o.t) / D.fade) * 8) / 8;
    if (u >= 1) pic(im, x, y); else for (let q = 0; q < PH; q += 2) { const v = (q + 1) / (PH / 2) - 1, w = round(PW / 2 * u * Math.sqrt(max(0, 1 - (v / (u || 1)) ** 2))); if (w) g.drawImage(im, PW / 2 - w, q, w * 2, 2, x + PW / 2 - w, y + q, w * 2, 2); } /* 가운데에서 퍼짐 */
  } g.globalAlpha = 1;
}
/* ---------- 한 번 솟는 흙. 앞쪽은 낮게 두어 눌리는 다리가 보임 ---------- */
const SHARDS = 17, UP = 0.3, HEAP = TONES.map(T => SOIL.map(so => so.slice(1, 4).map(c => `rgb(${rgb(c).map((v, j) => min(255, v * T[j]) | 0).join()})`)));
export function listArrive(list) {
  for (const o of pits) if (o.t < UP && seen(o, 80)) for (let i = 0; i < SHARDS; i++) {
    const a = i / SHARDS * 2 * PI + hash(i, o.n) * 0.25, r = o.R * 0.93 + 10 * out3(o.t / UP), x = o.x + cos(a) * r, y = o.y + sin(a) * r, hi = round(D.soil * (0.77 + hash(i, o.n + 4)) * (sin(a) > 0.2 ? 0.55 : 1) * sin(PI * min(1, 0.22 + 0.78 * o.t / UP)));
    if (hi > 0) list.push([y, () => { const col = HEAP[lit(o.x, o.y)][o.m]; for (let k = 0; k < hi; k++) { const w = max(2, round((9 + 6 * hash(i, 31)) * (1 - k / hi) ** 0.5 - 2 * hash(i + k, 8))), X = round(x + cos(a) * k * 0.6 - w / 2), Y = round(y * K - k); px(X, Y, w, 1, col[0]); px(X, Y, max(1, round(w * 0.45)), 1, col[k > hi * 0.7 ? 2 : 1]); } }]);
  }
}

/* ---------- 풀 ---------- */
const NEAR = 190, risen = o => smooth((o.t - 2.4) / 1.6); /* risen: 눌린 풀이 도로 일어선 정도 */
/* 한 포기의 [눕힘, 밝기, 들림]. 닿은 자리의 풀은 바깥으로 눕고, 둘레로 물결이 한 번 지나감 */
export function crush(q) {
  let bend = 0, up = 0;
  for (const o of pits) {
    if (o.t > 4) continue; const dx = q.x - o.x, dy = q.y - o.y; if (abs(dx) > NEAR || abs(dy) > NEAR) continue; const d = hypot(dx, dy), side = dx >= 0 ? 1 : -1;
    if (d < o.R + 29) bend += side * 8 * (1 - risen(o)); const a = o.t - d / 330; if (a > 0 && a < 0.32 && d < NEAR) { const k = (1 - d / NEAR) * sin(a / 0.32 * PI); bend += side * 13 * k; up = max(up, 7 * k); }
  }
  return bend || up ? [bend * D.sway, 0, round(up * D.sway)] : null;
}
/* 눌린 풀의 높이(점). 그대로면 0 */
export function dent(q) {
  let tall = 1; for (const o of pits) { if (o.t > 4) continue; const dx = q.x - o.x, dy = q.y - o.y, R = o.R + 3; if (abs(dx) > R + 26 || abs(dy) > R + 26) continue; const d = hypot(dx, dy); if (d < R + 26) tall = min(tall, mix(d < R ? 0.2 : 0.6, 1, risen(o))); }
  return tall < 1 ? max(3, round(Ruin.TH * tall)) : 0;
}
/* 처음 닿을 때 멈칫하지 않게 미리 만들어 올려 둠. view/warm.js */
export function warmArrive() { const all = new Set(Object.values(FOES).filter(f => f.settle).map(f => f.crater || SMALL)); for (const R of all) for (const m of [0, 1]) for (const v of [0, 1, 2]) for (const l of [0, 1]) g.drawImage(pitOf(m, R, v, l), 0, 0); }
