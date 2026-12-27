/* 늦은 패링: 기사와 조각만 되감김. 밀려난 쪽의 잔상이 먼 것부터 사라지고, 장갑 조각이 빛줄기를 거슬러 붙고, 불똥이 닿은 점으로 모여 금빛 십자(parry.js)로 이어짐
   모두 원래 있던 0.1초의 멈춤 안에서 끝남. 규칙과 S 의 값, 기사의 실제 자리는 건드리지 않음 */
import { Hero } from '../art/knight.js';
import { CLASH, HURT } from '../art/hero-poses.js';
import { hash, pane } from '../art/shapes.js';
import { mix } from '../art/sprite.js';
import { DATA, K, g } from '../core/config.js';
import { STAGES } from '../core/stages.js';
import { S } from '../core/state.js';
import { cl, dash, out3, pic, px } from './dots.js';
import { from, rnd } from './ground.js';
import { drawPlate, latest, piece, rim } from './hit.js';
const { sin, cos, hypot, max, min, floor, ceil, round, abs, atan2, PI } = Math, BACK = DATA.look.late.back, HIGH = 26, FAR = 0.17; /* FAR: 조각이 이만큼 더 날아간 모습에서 돌아옴 */
const W0 = '#ffffff', B1 = '#8fc8ff', B3 = '#2a5cbe', G0 = '#fff0b8', G1 = '#ffd566', RED = '#c4303a', PALE = '#ff6a5e';
const SEAT = [[-12, -41], [12, -39], [1, -35], [-7, -25], [8, -27], [-6, -14], [8, -13], [0, -48]]; /* 조각이 붙는 몸의 자리 */
let turn = null;

/* w: 없던 일이 된 피격, gone: 그때 떨어진 조각 */
export function rewind(w, gone) {
  if (!w) return; from('late'); const c = -cos(w.a), s = -sin(w.a) * K, l = hypot(c, s), bx = c / l, by = s / l, x = S.x + cos(w.a) * 30, y = S.y + sin(w.a) * 30, a = atan2(by, bx), all = [...gone];
  if (!w.block) while (all.length < gone.length + 2) all.push(piece(all.length < 2, all.length)); /* 돌아오는 것은 떨어진 것보다 둘 많음 */
  turn = { w, at: S.t, t: 0, lag: -1, x, y, bx, by, motes: [], back: all.map((p, i) => {
    const seat = SEAT[(i * 3 + w.n) % SEAT.length], b = a + (i % 2 ? 1 : -1) * (1.05 + 0.42 * floor(i / 2) + 0.15 * hash(i, w.n + 3)), r = 50 + 24 * hash(i, w.n + 7); /* 잔상을 비켜 양옆에서 */
    return { p, sx: seat[0], sy: seat[1], fx: S.x + cos(b) * r, fy: S.y * K - HIGH - 6 + sin(b) * r * 0.85, end: 0.42 + 0.34 * i / max(1, all.length - 1) };
  }) };
  const X = x, Y = y * K - HIGH, e = rim(w.a); /* 불똥은 때린 쪽 반원에서, 붉은 점은 화면 가장자리에서 */
  for (let i = 0; i < 11; i++) { const b = a + PI + ((i + 0.5) / 11 * 2 - 1) * 1.9 + rnd(-0.1, 0.1), r = rnd(34, 60); turn.motes.push({ x: X + cos(b) * r, y: Y + sin(b) * r * 0.85, d: rnd(0.35, 0.5), s: i % 3 ? 2 : 3, c: i % 3 === 1 ? PALE : i % 3 ? B1 : W0 }); }
  for (let i = 0; i < 6; i++) { const v = ((i + 0.5) / 3 - 1) * 100; turn.motes.push({ ...e.at(v), d: rnd(0.3, 0.42), s: 2, c: RED, rim: true }); }
}
/* 누른 뒤의 첫 프레임에 가장 멀리 밀려난 모습부터 보이도록 시계는 한 프레임 늦게 감(lag) */
export function lateClock(dt) { if (!turn) return; if (turn.lag < 0) turn.lag = dt; else if ((turn.t += dt) > 1) turn = null; }
export function lateReset() { turn = null; }
/* 되감는 중이면 그것 */
export const turning = () => STAGES.late && turn && turn.t < BACK && S.stop > 0 ? turn : null;
/* at 순간의 패링이 금빛 십자를 미루는 시간 */
export const waits = at => STAGES.late && turn && turn.at === at ? BACK + max(0, turn.lag) : 0;
const left = o => 1 - cl(o.t / BACK / 0.8) ** 1.25; /* 남은 되감기 1 → 0 */
/* 기사를 옮겨 그릴 만큼(화면의 점) */
export const slip = () => { const o = turning(), w = o ? left(o) * 13 : 0; return o ? [o.bx * w, o.by * w] : [0, 0]; };
/* 가장자리의 붉은 점도 함께 물러남: [피격, 남은 정도] */
export const ebbing = () => { const o = turning(); return o ? [o.w, left(o) ** 2] : null; };

/* ---------- 기사 ---------- */
const CALM = { ...CLASH, win: 0 }, TRAIL = [[17, 0.45, '#a9d6ff', 0.8], [31, 0.8, '#6fb2ff', 0.74], [46, 1.1, '#4488ea', 0.68], [62, 1.35, '#2f62c4', 0.6]]; /* 잔상: 거리, 꺾인 정도, 색, 짙기 */
const shades = TRAIL.map(() => pane(Hero.N, Hero.N)), glow = pane(Hero.N, Hero.N); let whose = 0, made = 0;
const bent = (w, u) => { const f = cos(w.a - w.face), s = sin(w.a - w.face); return mix(CALM, { ...HURT, pel: [10 + 32 * f, 0, s * 14], tor: [6 + 54 * f, 0, s * 40], head: [-f * 6, 0, s * -20], jet: [-64, 38], wing: 1.1, lift: 0 }, u); };
/* 기사를 그리기 전에 부름. 잔상은 한꺼번에 그리면 그 프레임이 늦어지므로, 되돌릴 수 있는 동안 한 프레임에 하나씩 미리 그려 둠 */
export function readyHero() {
  const o = turning(), w = o ? o.w : STAGES.late && S.late ? latest() : null; Hero.flinch.back = null; if (!w) return;
  if (whose !== w.n) { whose = w.n; made = 0; }
  while (made < TRAIL.length) {
    const [, u, c] = TRAIL[made], x = shades[made++].getContext('2d'); Hero.still(S, bent(w, u));
    x.globalCompositeOperation = 'copy'; x.drawImage(Hero.art, 0, 0); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = 0.84; x.fillStyle = c; x.fillRect(0, 0, Hero.N, Hero.N); x.globalAlpha = 1; if (!o) break;
  }
  if (o) Hero.flinch.back = bent(w, left(o) * 1.15);
}

/* ---------- 그리기: 색이 빠진 화면 위 ---------- */
export function drawLate() {
  const o = turning(); if (o) return drawTurn(o);
  const t = turn ? turn.t - BACK : -1; if (!STAGES.late || t < 0 || t >= 0.09) return; const v = out3(t / 0.09); /* 십자에서 짧게 튀는 금빛 */
  for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * 2 * PI, r = 11 + (i & 1 ? 26 : 17) * v; dash(turn.x + cos(a) * r, turn.y * K - HIGH + sin(a) * r, a, 8 * (1 - v) + 1, i & 1 ? 1 : 2, i & 1 ? G1 : G0); }
}
function drawTurn(o) {
  const w = left(o), [ox, oy] = slip(), X = S.x + ox, Y = S.y * K + oy, u = o.t / BACK, hero = im => pic(im, X - Hero.CX, Y - Hero.GY);
  for (let i = TRAIL.length; i--;) { const [d, , , a] = TRAIL[i], r = d * (0.45 + 0.55 * w); if (u > 0.56 - i * 0.14) continue; g.globalAlpha = a; pic(shades[i], X + o.bx * r - Hero.CX, Y + o.by * r - Hero.GY); } g.globalAlpha = 1;
  hero(Hero.art);
  for (const q of o.back) { /* 하나씩, 가는 빛줄기를 거슬러 */
    const at = v => [X + q.sx + (q.fx - X - q.sx) * v, Y + q.sy + (q.fy - Y - q.sy) * v - 40 * v * (1 - v)], v = 1 - cl((u - 0.1) / (q.end - 0.1)) ** 1.4; if (v <= 0) continue; const [x, y] = at(v);
    if (u > 0.08) for (let i = 0; i < 44; i++) { const e = i / 44; if (e >= v && i & 1) continue; const [lx, ly] = at(e); px(lx, ly, 1, 1, e < v ? e > v - 0.35 ? W0 : B1 : B3); }
    drawPlate({ ...q.p, x, y: y / K, z: 0, a: q.p.a + q.p.va * FAR * v, f: q.p.f + q.p.vf * FAR * v, lie: false, bright: true });
  }
  if (fresh(o)) hero(glow);
  for (const q of o.motes) { /* 닿은 한 점으로 빨려 듦 */
    const X1 = o.x, Y1 = o.y * K - HIGH, at = t => { const v = cl((t / BACK - q.d) / (0.98 - q.d)) ** 1.35; return [q.x + (X1 - q.x) * v, q.y + (Y1 - q.y) * v, v]; }, [x, y, v] = at(o.t); if (v >= 1 || v <= 0) continue;
    const [x0, y0] = at(o.t - 0.013), n = max(1, min(q.rim ? 20 : 22, ceil(max(abs(x - x0), abs(y - y0))))), l = hypot(x - x0, y - y0) || 1;
    for (let i = 0; i < n; i++) { if (i > n * 0.5 && i & 1) continue; const s = i < 3 ? q.s : i < n * 0.5 ? max(1, q.s - 1) : 1; px(x - (x - x0) / l * i, y - (y - y0) / l * i, s, s, i < 3 ? q.c : q.rim ? RED : q.c === W0 ? B1 : q.c); }
  }
  if (u > 0.7) { const gold = u > 0.92, r = gold ? 4 : 2 + round((u - 0.7) * 5), x = round(o.x), y = round(o.y * K - HIGH), c = gold ? G1 : PALE; px(x - r, y - r + 1, r * 2, r * 2 - 2, c); px(x - r + 1, y - r, r * 2 - 2, r * 2, c); px(x - r + 2, y - r + 2, r * 2 - 4, r * 2 - 4, W0); } /* 붉은 것은 잠깐 맺혔다가 곧바로 금빛 */
}
/* 막 붙은 면이 짧게 빛남. 몸의 도트 위에만 칠함 */
function fresh(o) {
  const on = o.back.filter(q => { const a = o.t - q.end * BACK; return a > -0.001 && a < 0.0155; }); if (!on.length) return false;
  const x = glow.getContext('2d'); x.globalCompositeOperation = 'copy'; x.drawImage(Hero.art, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = W0; x.beginPath();
  for (const q of on) { const w = min(6, q.p.w + 2), t = min(4, q.p.h + 1), X = Hero.CX + q.sx, Y = Hero.GY + q.sy; x.moveTo(round(X - w), round(Y - t)); x.lineTo(round(X + w * 0.7), round(Y - t)); x.lineTo(round(X + w), round(Y + t)); x.lineTo(round(X - w * 0.8), round(Y + t)); x.closePath(); }
  x.fill(); return true;
}
