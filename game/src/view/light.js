/* 빛의 단계: 하늘과 불빛으로 벽, 풀, 조각, 캐릭터를 밝힘 */
import { mix } from '../art/sprite.js';
import { shine } from '../art/raster.js';
import { DATA, K } from '../core/config.js';
import { ease } from '../core/space.js';
import { STAGES, deep } from '../core/stages.js';
import { S } from '../core/state.js';
import { readyBroken, skinOf } from './broken.js';
import { readyDepth, warmMeadow } from './depth.js';
import { near } from './bodylight.js';
import { DIM, SHADE, land, pane, tufts } from './land.js';
import { PAD, clear, grassFull, grassShade, sky, sunAt, warm } from './sky.js';
import { gather, lampAt, lamps, shineMap } from './lamps.js';
const { max, min, floor, round } = Math, SUN = DATA.look.sky.sun;
near.lamps = () => lamps;

/* 이번 프레임의 빛을 준비. 캐릭터를 그리기 전에 부름. 켜거나 끈 순간이면 true */
export function lightUp() {
  const was = shine.on; shine.on = STAGES.light || shine.always; turn++; sky.X = floor(S.cx) - PAD; sky.Y = floor(S.cy) - PAD;
  if (readyDepth()) for (const P of drawn) if (P) { P.dark = -1; P.at = -9; } /* 배경의 깊이를 켜거나 끈 순간, 벽을 모두 다시 칠함 */
  if (STAGES.light) { warm(deep() && warmMeadow); } readyBroken(); if (STAGES.light) { gather(); shineMap(); }
  return was !== shine.on;
}
/* ---------- 벽: 낮의 그림에 구름 그늘과 등불을 얹음 ---------- */
const drawn = [], soft = [], work = pane(400, 400), half = pane(200, 200), COOL = SHADE.map((v, i) => v / (v + SUN[i]));
/* 하늘이 열린 정도. 방금 화면에 들어온 벽(fresh)은 곧바로, 보이던 벽은 서서히 */
const open = (i, [x, y], fresh) => { const s = (clear(x, y + 14) + clear(x - 30, y + 14) + clear(x + 30, y + 14) + clear(x, y - 20)) / 4; return soft[i] = fresh ? s : soft[i] + (s - soft[i]) * ease(0.22); };
let turn = 0; /* 벽은 세 프레임에 한 번씩 번갈아 다시 칠함 */
export function litProp(i, b) {
  const { w, h } = b, skin = skinOf(i); let P = drawn[i]; if (P && P.skin !== skin) { P.dark = -1; P.at = -9; } /* 방금 부서짐 */ if (P && turn - P.at < 3 && (turn + i) % 3) return P; const fresh = !P || turn - P.at > 4; P = P || (drawn[i] = pane(w, h)); P.at = turn; P.skin = skin;
  const [day, front, behind] = skin || land().props[i], x = P.x, dark = round((1 - open(i, b.model.at, fresh)) * 40) / 40;
  const hit = lamps.filter(o => o.a > 0.03 && o.x + o.r > b.x && o.x - o.r < b.x + w && (o.y + o.r) * K > b.y && (o.y - o.r) * K - 60 < b.y + h);
  if (!hit.length && P.dark === dark) return P; P.dark = hit.length ? -1 : dark;
  x.globalCompositeOperation = 'copy'; x.drawImage(day, 0, 0);
  if (dark > 0.02) { x.globalCompositeOperation = 'multiply'; x.fillStyle = `rgb(${COOL.map(v => 255 * mix(1, v, dark * 0.9)).join()})`; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'destination-in'; x.drawImage(day, 0, 0); }
  for (const back of hit.length ? [false, true] : []) {
    const set = hit.filter(o => o.y < b.key(max(b.x, min(b.x + w, o.x))) - 2 === back), q = work.x, d = half.x; if (!set.length) continue;
    q.save(); q.beginPath(); q.rect(0, 0, w, h); q.clip(); /* 벽의 크기만큼만 칠함 */
    d.globalCompositeOperation = 'source-over'; d.fillStyle = '#000'; d.fillRect(0, 0, w / 2, h / 2); d.globalCompositeOperation = 'lighter'; /* 번지는 빛은 반 크기로 그려 키움 */
    for (const o of set) for (let k = 8; k >= 1; k--) { const v = o.a * 0.36 * (1.12 - k / 8); d.fillStyle = `rgb(${o.c.map(t => t * v).join()})`; d.beginPath(); d.ellipse((o.x - b.x) / 2, (o.y * K - b.y - o.z) / 2, o.r * k / 16, o.r * k / 16 * 0.8, 0, 0, 7); d.fill(); }
    q.globalCompositeOperation = 'copy'; q.drawImage(half, 0, 0, w / 2, h / 2, 0, 0, w, h); q.globalCompositeOperation = 'multiply'; q.drawImage(back ? behind : front, 0, 0); q.globalCompositeOperation = 'destination-in'; q.drawImage(day, 0, 0); q.restore();
    x.globalCompositeOperation = 'lighter'; x.drawImage(work, 0, 0, w, h, 0, 0, w, h);
  }
  return P;
}
/* ---------- 풀: glow는 물결이 더하는 밝기 ---------- */
/* 등불 색을 몇 단계로 줄여, 폭발 때 새로 만드는 묶음이 적게 함 */
function few(l) { if (!l) return null; const m = max(...l); if (m < 0.07) return null; const n = m < 0.16 ? 0.1 : m < 0.32 ? 0.23 : m < 0.6 ? 0.45 : 0.8; return l.map(v => round(v / m * 4) / 4 * n); }
const BASE = [grassShade, grassFull, [1, 1, 1]], plain = [[], [], []]; /* 그늘, 햇볕, 빛을 껐을 때 */
export function grassSheet(q, glow) {
  const n = round(glow * 5), k = 1 + n / 5, sun = STAGES.light ? sunAt(q.x, q.y) : 2, c = BASE[sun], l = STAGES.light ? few(lampAt(q.x, q.y)) : null;
  if (!l) return plain[sun][n + 5] || (plain[sun][n + 5] = tufts(c.map(v => v * k)));
  return tufts([c[0] * k + l[0] * 1.9, c[1] * k + l[1] * 1.9, c[2] * k + l[2] * 1.9]);
}
/* ---------- 튀는 조각과 연기. 뜨거운 색은 그대로 ---------- */
const parsed = new Map(), DAY = SHADE.map((v, i) => v + SUN[i] * 0.7);
export function bitColor(p, own = p.c) {
  let c = parsed.get(own); if (!c) { c = [1, 3, 5].map(i => parseInt(own.slice(i, i + 2), 16)); c.hot = max(...c) > 235 || max(...c) - min(...c) > 110; parsed.set(own, c); }
  if (c.hot) return own; const l = lampAt(p.x, p.y); return `rgb(${c.map((v, i) => min(255, v * (DAY[i] + (l ? l[i] * 2.4 : 0)) + (l ? l[i] * 34 : 0)) | 0).join()})`;
}
