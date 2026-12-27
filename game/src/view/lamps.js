/* 불빛: 기사, 적, 탄, 폭발이 내는 빛을 모음. 지도에 그리는 것은 kit/lamps.js */
import { Edge, Lamps } from '../../kit/lamps.js';
import { ram } from '../art/ram.js';
import { cl } from '../art/sprite.js';
import { DATA, H, K, W, g } from '../core/config.js';
import { FOES } from '../core/registry.js';
import { STAGES } from '../core/stages.js';
import { ROCKS, S } from '../core/state.js';
import { blastOf } from '../fx/blast.js';
import { shineEffects } from '../fx/effects.js';
import { LEFT } from '../fx/wreck.js';
import { land } from './land.js';
import { VT, VW, cutLand, gloomy, sky } from './sky.js';
const { sin, cos, hypot, max, min, floor, round } = Math;

const HOT = [255, 140, 70], GOLD = [255, 205, 110], BLUE = [120, 180, 255], PALE = [165, 205, 255], MINT = [130, 235, 200], WHITE = [255, 226, 196], BLAST = [255, 118, 48], RAM = [214, 134, 52];
const L = Lamps(g, { wide: VW, high: VT, squash: K }), { add } = L;
export let lamps = [];
const born = new WeakMap(); /* 잔해가 터진 때 */
/* 부스트의 불빛. 래밍이 준비되면 금색으로 */
const jet = () => { if (!(STAGES.ram && ram.ready)) return BLUE; const v = 1 - (1 - cl((S.t - ram.since) / 0.08)) ** 3; return BLUE.map((c, i) => round(c + (RAM[i] - c) * v)); };
export function gather() {
  lamps = L.begin(); const NEW = STAGES.shot, cool = NEW ? PALE : MINT, flick = 0.93 + 0.07 * sin(S.t * 47);
  if (!S.dead) {
    if (S.dash > 0 || S.boost) add(S.x - S.dx * 20, S.y - S.dy * 20, 130 + 30 * S.pow, jet(), 0.6 * flick, 26, S, 22);
    else add(S.x, S.y, 74, BLUE, 0.16 + 0.16 * min(1, hypot(S.vx, S.vy) / DATA.player.speed), 26, S);
    if (S.weapon === 1 && S.rmb && !S.reload) { const p = 1 - S.bloom; add(S.x + cos(S.face) * 26, S.y + sin(S.face) * 26, 50 + 40 * p, p > 0.9 ? GOLD : cool, 0.5 * p, 24, S); }
  }
  for (const b of S.beams) {
    if (b.crit ? NEW : STAGES.rifle) continue; /* fx/shot.js, fx/rifle.js 가 밝힘 */
    const p = b.t / b.m, n = b.crit ? max(1, min(4, floor(hypot(b.x2 - b.x1, b.y2 - b.y1) / 110))) : 1;
    for (let i = 0; i <= n; i++) add(b.x1 + (b.x2 - b.x1) * i / n, b.y1 + (b.y2 - b.y1) * i / n, b.crit ? 150 : 80, b.crit ? GOLD : cool, (b.crit ? 0.8 : 0.5) * p, 22, S, i ? 0 : 14);
  }
  if (S.t - S.fireA < 0.09 && !(S.fireCrit ? NEW : STAGES.rifle)) add(S.x + cos(S.face) * 40, S.y + sin(S.face) * 40, 120, S.fireCrit ? GOLD : cool, 0.9, 24, S, 18);
  for (const b of S.shots) add(b.x, b.y, 78, b.mine ? STAGES.parry ? [150, 200, 255] : MINT : FOES[b.from].lamp || HOT, 0.6, 22, b, 15);
  for (const e of S.foes) if (FOES[e.kind].shine && !(e.drop > 0)) FOES[e.kind].shine(e, add, flick);
  for (const w of S.wrecks) {
    if (w.how === 'overload' && !w.step) { const p = w.age / 0.42; add(w.x, w.y, 60 + 90 * p, WHITE, 0.3 + 0.6 * p, 26, w, 20 * p); continue; }
    if (!w.scorch) continue; if (!born.has(w)) born.set(w, S.t);
    const a = S.t - born.get(w), big = FOES[w.kind].heavy ? 1.9 : 1, q = Math.exp(-a * (big > 1 ? 2.1 : 4.2));
    if (!blastOf(w)) add(w.x, w.y, (170 + 110 * min(1, a * 9)) * big, a < 0.05 ? WHITE : BLAST, 1.05 * q, 30, w, 46 * q * big);
    add(w.x, w.y, 70, HOT, 0.42 * min(1, a * 3) * cl((LEFT - 1 - w.age) / 2) * (0.85 + 0.15 * sin(S.t * 13 + w.x)), 8, w);
  }
  shineEffects(add);
}
/* 빛을 막는 것: 가까운 벽, 기사, 작은 적 */
function walls() {
  const body = (o, r) => ({ x: o.x, y: o.y, hw: r, hd: r, rr: 0, c: 1, s: 0, own: o });
  return ROCKS.filter(q => q.x > S.cx - 260 && q.x < S.cx + W + 260 && q.y * K > S.cy - 160 && q.y * K < S.cy + H + 160).concat(body(S, 8), S.foes.filter(e => !FOES[e.kind].heavy).map(e => body(e, 10)));
}
export const shineMap = () => L.shine(sky.X, sky.Y, walls());
/* 땅의 한 점이 받는 불빛 [r, g, b]. 어두우면 null */
export const lampAt = L.at;
export const drawGlow = () => L.glow(q => q.drawImage(...cutLand(land().plain)));
export const drawHalo = L.halo;
/* 화면 가장자리의 어둠. 보스가 있으면 조금 더 짙음 */
const edge = Edge(g, W, H), EDGE = DATA.look.sky.edge;
export const drawEdge = () => edge(EDGE[0] + (EDGE[1] - EDGE[0]) * gloomy());
