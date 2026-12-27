/* 맞은 방향이 보이는 타격: 때린 쪽으로 뻗는 조각, 꺾이며 밀리는 몸, 부서질 때까지 남는 상처
   적이 맞은 것을 보고 그리기만 함. 피해, 밀림, 멈춤, 흔들림은 그대로이고, 부서지는 순간은 blast 가 맡음. 자세와 상처의 그림은 art/wounds.js, 총상은 art/holes.js
   적마다 다른 값은 부품의 wounds 에 적음(foes/, boss/). 비운 것은 아래의 COMMON. 수치는 data/look.js */
import { CUT, RUT } from '../art/dirt.js';
import { hash } from '../art/shapes.js';
import { RGB } from '../art/sprite.js';
import { INK } from '../art/holes.js';
import { LAST, wave } from '../art/wounds.js';
import { DATA, K } from '../core/config.js';
import { FOES } from '../core/registry.js';
import { STAGES } from '../core/stages.js';
import { S } from '../core/state.js';
import { sunAt } from '../core/sun.js';
import { cl, dash, out3, px, spike } from './dots.js';
import { aside, clod, grassy, keep, luck, press, puff, rnd } from './ground.js';
import { flight } from './rifle.js';
const { sin, cos, hypot, max, min, floor, round, abs, atan2, exp, PI } = Math, D = DATA.look.impact;
const WHITE = '#ffffff', PALE = '#d8f0ff', SKY = '#8fc8ff', BLUE = '#4a94f0', MOST = 320;

/* plate 장갑의 재료, tall 맞는 높이, wide 몸의 반너비, near 커서 맞은 쪽에 붙여 그리는 거리, size 상처의 크기, heart 몸통의 가운데(비우면 부품의 가운데),
   out 가운데에서 상처까지의 거리, low 상처를 내리는 거리, feet 땅을 긁는 발 [x, y](비우면 바퀴 하나), hole 총상(art/holes.js) */
const COMMON = { plate: 'O', tall: 27, wide: 15, near: 0, size: 1, heart: [0, 0, 20], out: 6, low: 0, hole: { r: 7, gap: 12, most: 3, from: [10, 2, -6, -12], step: 3.4 } }, known = new Map();
const kindOf = e => { let w = known.get(e.kind); if (!w) known.set(e.kind, w = { ...COMMON, ...FOES[e.kind].wounds }); return w; };
const hotOf = e => FOES[e.kind].hot, chipsOf = e => FOES[e.kind].plate || FOES[e.kind].shot;

/* 적마다 { list 상처들, hit 마지막으로 맞은 것 }. 적이 사라지면 함께 사라짐 */
const marks = new WeakMap(), hits = [], bits = [];
const of = e => { let o = marks.get(e); if (!o) marks.set(e, o = { list: [], hit: null }); return o; };

/* ---------- 맞은 순간 ---------- */
/* hurt 피해가 들었는지, type 공격의 속성, ang 때린 쪽, push 밀리는 세기. 적의 hit 이 부름. 부서지는 한 방은 부르지 않음 */
export function struck(e, hurt, type, ang, push = 0) {
  if (!hurt && type !== 'bullet') return; const i = S.swing ? S.swing.i : 0, ram = type === 'impact' && (push > 600 || S.boost);
  if (type === 'cut') hitBy(e, 'cut', ang, i === 2 ? 1.5 : 1, { i, way: [-1, 1, -1][i] });
  else if (type === 'bullet') hitBy(e, hurt ? 'shot' : 'block', ang, push > 200 ? 1.35 : 1); /* 되돌려 보낸 총알은 더 셈 */
  else hitBy(e, 'blunt', ang, ram ? 1.7 : 1.35, { ram: ram && !FOES[e.kind].heavy, charge: ram });
}
/* 패링당해 튕겨 나감. 피해가 없어 hit 을 거치지 않음 */
export const bounced = e => { if (e.hp > 0) hitBy(e, 'blunt', atan2(e.y - S.y, e.x - S.x), 1.1, { parry: true }); };
/* what: cut 사벨, shot 총탄, blunt 충격, block 장갑이 튕김. way 칼날이 지나가는 쪽, i 몇 번째 타 */
function hitBy(e, what, ang, power, more) {
  aside('impact', () => { const w = kindOf(e), ox = -cos(ang) * w.near, oy = -sin(ang) * w.near; land({ e, what, ang, power, i: 0, way: -1, t: 0.02, ox, oy, x: e.x + ox, y: e.y + oy, n: floor(luck() * 999), h: w.tall, r: w.wide, wait: flight.wait, ...more }); });
}
/* 맞은 그림이 나오는 때. 라이플의 탄은 눈에 보이게 날아가므로 닿을 때까지 기다림(fx/rifle.js). 그사이 부서진 적에게는 그리지 않음 */
const coming = [];
function land(o) {
  if (o.wait > 0) return void coming.push(o); hits.push(o); fan(o); if (o.what === 'block') return graze(o); of(o.e).hit = { ...o, slid: 0, px: o.e.x, py: o.e.y, done: false }; wound(o);
}

/* ---------- 때린 쪽으로 뻗는 조각 ---------- */
/* 멈춘 첫 장면에서도 이미 뻗어 있게 조금 나아간 자리에서 시작함 */
function bit(o, a, v, up, p) { if (bits.length >= MOST) return; const q = { x: o.x, y: o.y, z: o.h, vx: cos(a) * v, vy: sin(a) * v, vz: up, t: 0.02, life: 0.3, w: 2, l: 10, c: [WHITE, SKY, BLUE], charge: o.charge, ...p }, go = p.form === 'lump' || p.form === 'plate' ? 0.03 : 0.045; q.x += q.vx * go; q.y += q.vy * go; q.z += q.vz * go; bits.push(q); }
/* 칼날이 몸에 긋는 기울기(화면의 각): 1타 내려 벰, 2타 되돌려 벰, 3타 가로로 돌려 벰 */
const slant = o => [-0.95, 0.75, -0.12][o.i] * (cos(o.ang) < -0.05 ? -1 : 1), edge = o => o.ox || o.oy ? 12 : o.r + 8;
function fan(o) {
  const q = o.power, n = v => max(1, round(v * D.fan * q)), c = cos(o.ang), s = sin(o.ang), P = chipsOf(o.e), H = hotOf(o.e), R = o.r;
  if (o.what === 'cut') { /* 칼날이 빠져나간 쪽으로 길고 얇은 조각 */
    const to = o.ang + o.way * 0.5, N = n(13), f = slant(o);
    for (let i = 0; i < N; i++) { const u = (i + luck()) / N - 0.5, k = u * 2.2 * R; bit(o, to + u * 1.5, rnd(210, 470) * q ** 0.4, rnd(-20, 70) - sin(f) * u * 300, { x: o.x + cos(f) * k + c * R * 0.4, y: o.y + s * R * 0.4, z: o.h - sin(f) * k, form: 'sliver', l: rnd(16, 34) * q ** 0.4, w: rnd(2, 4), life: rnd(0.26, 0.44), g: 90 }); }
    for (let i = 0; i < n(4); i++) bit(o, to + rnd(-0.6, 0.6), rnd(90, 210), rnd(60, 150), { form: 'plate', l: rnd(8, 13), w: 3, c: [P[i % 2], INK], life: rnd(0.45, 0.65), r: rnd(0, 6), vr: rnd(-16, 16) });
  } else if (o.what === 'shot') { /* 뚫고 나간 쪽으로 좁게 튀는 파편 */
    for (let i = 0; i < n(18); i++) bit(o, o.ang + (luck() + luck() - 1) * 0.36, rnd(170, 560), rnd(-20, 60), { x: o.x + c * R, y: o.y + s * R, form: 'chip', w: floor(rnd(2, 5)), l: rnd(7, 16), c: i % 3 ? [WHITE, H[1], H[2]] : [WHITE, P[1], P[0]], life: rnd(0.2, 0.4), g: 200 });
  } else if (o.what === 'blunt') { /* 덩어리가 앞으로 넓게 떨어져 나감 */
    const N = n(7); for (let i = 0; i < N; i++) { const u = (i + luck()) / N - 0.5; bit(o, o.ang + u * 1.7, rnd(110, 230) * q ** 0.5 + (o.ram ? 330 : 0), rnd(90, 190), { x: o.x + c * R * 0.6, y: o.y + s * R * 0.6, form: 'lump', w: floor(rnd(4, 8)), c: [P[i % 3], P[(i + 1) % 2]], life: rnd(0.55, 0.8), g: 620 }); }
  } else for (let i = 0; i < 7; i++) bit(o, o.ang + PI + ((i + 0.5) / 7 - 0.5) * 2.5, rnd(190, 330), rnd(40, 160), { x: o.x - c * edge(o), y: o.y - s * edge(o), form: 'sliver', l: rnd(9, 17), w: 1.6, c: [WHITE, PALE, SKY], life: rnd(0.16, 0.28), g: 200 }); /* 튕긴 총탄은 쏜 쪽으로 되돌아 부채처럼 */
}
function drawBit(p) {
  const u = p.t / p.life, x = p.x, y = p.y * K - p.z, c = p.c[min(p.c.length - 1, floor(u * p.c.length))], w = p.w;
  if (p.form === 'sliver' || p.form === 'chip') { const a = atan2(p.vy * K - p.vz, p.vx), long = p.form === 'sliver', l = p.l * (1 - u * (long ? 0.65 : 1)); dash(x - cos(a) * l, y - sin(a) * l, a, l, long ? w * (1 - u * 0.6) : 1, c); if (!long) px(x - 1, y - 1, w, w, c); }
  else if (p.form === 'plate') { dash(x, y + 1, p.r, p.l, 2, p.c[1]); dash(x, y, p.r, p.l, 2, p.c[0]); }
  else if (p.form === 'lump') { px(x - w / 2 - 1, y - w / 2 - 1, w + 2, w + 1, INK); px(x - w / 2, y - w / 2, w, w - 1, u < 0.12 ? WHITE : p.c[0]); if (u >= 0.12) px(x - w / 2, y - w / 2, w - 1, 2, p.c[1]); }
  else px(x, y, w, w, c);
}
/* 맞은 자리의 한순간: 잘린 빛, 뚫린 구멍의 빛줄기, 납작한 고리, 튕긴 자리의 가로선 */
function drawHit(o) {
  const t = o.t - 0.02, X = o.x, Y = o.y * K - o.h, c = cos(o.ang), s = sin(o.ang) * K, L = hypot(c, s), a = atan2(s, c), R = o.r, at = v => [X + c / L * v, Y + s / L * v];
  if (o.what === 'cut' && t < 0.2) { /* 몸을 가로지르는 가는 빛이 칼날이 간 쪽으로 빠져나감. 세 타마다 기울기가 다름 */
    const k = 1 - t / 0.2, b = slant(o) + (o.way * (cos(o.ang) < -0.05 ? -1 : 1) < 0 ? 0 : PI), l = (o.i === 2 ? 44 : 34) * (R / 15) ** 0.5, from = -l + 1.7 * l * cl((t - 0.05) / 0.15), len = l * 1.1 - from; if (len <= 0) return;
    const go = 12 * D.body, x = X + c / L * go + cos(b) * from, y = Y + s / L * go + sin(b) * from; dash(x, y, b, len, 7 * k + 1, BLUE); dash(x, y, b, len, 5 * k + 1, SKY); dash(x, y, b, len, 3.4 * k, WHITE);
  } else if (o.what === 'shot' && t < 0.12) { const k = 1 - t / 0.12, [x, y] = at(-R); spike(x, y, a, R * 2 + 26, 3.4 * k, SKY); spike(x, y, a, R * 2 + 14, 2 * k, WHITE); for (const b of [a + PI / 2, a - PI / 2]) spike(x, y, b, 9 * k + 2, 3 * k + 1, WHITE); }
  else if (o.what === 'blunt' && !o.parry && t < 0.26) disc(o, t / 0.26, a, X, Y); /* 패링은 fx/parry.js 의 고리가 있음 */
  else if (o.what === 'block' && t < 0.14) { const k = 1 - t / 0.14, [x, y] = at(-edge(o)); for (const b of [a + PI / 2, a - PI / 2]) { spike(x, y, b, 17 * k + 3, 4 * k + 1, SKY); spike(x, y, b, 13 * k + 2, 2.6 * k + 1, WHITE); } }
}
/* 때린 쪽을 바라보는 납작한 고리. 짧은 쪽이 때린 방향 */
function disc(o, u, a, X, Y) {
  const r = (11 + 25 * out3(u)) * o.power ** 0.5 * (o.r / 15) ** 0.4, go = 6 + 16 * out3(u), c = cos(a), s = sin(a), w = 4 * (1 - u) + 1, n = round(r * 5);
  for (const [k, col] of [[0.86, BLUE], [0.94, SKY], [1, WHITE]]) for (let i = 0; i < n; i++) { const f = i / n * PI * 2; if (hash(floor(f * 5), o.n) < (u - 0.35) * 1.4) continue; const p = cos(f) * r * k * 0.36 + go, d = sin(f) * r * k, q = max(1, round(w * (0.45 + 0.55 * abs(sin(f / 2))) * (k === 1 ? 0.7 : 1))); px(X + c * p - s * d - q / 2, Y + s * p + c * d - q / 2, q, q, col); }
}

/* ---------- 꺾이고 밀리는 몸 ---------- */
const live = e => { const o = STAGES.impact && marks.get(e); return o && o.hit && o.hit.t < LAST ? o.hit : null; };
/* 지금 꺾여 있는지. 그동안은 매 프레임 새로 그림 */
export const flexing = e => !!live(e);
const LATE = 0.45, sagOf = l => { const d = l.filter(o => o.what === 'blunt' && o.set); return d.length ? { a: d[d.length - 1].dir, by: min(0.2, D.sag * d.length) } : null; };
/* 그릴 때 넘기는 것: hit 꺾인 정도, sag 충격으로 기운 채 남은 정도, 그리고 상처들(art/wounds.js). 맞은 적이 없으면 null */
export function woundsOf(e) {
  const o = STAGES.impact && marks.get(e); if (!o || !o.list.length && !o.hit) return null; const h = live(e), w = kindOf(e), { skin } = FOES[e.kind];
  return { hit: h && { what: h.what, ang: h.ang, way: h.way, v: wave(h.t - 0.02) * D.body * h.power ** LATE }, sag: sagOf(o.list), list: o.list, look: { t: S.t, hot: hotOf(e), plate: STAGES.foe && skin ? skin.cool : RGB[w.plate], dark: STAGES.light && sunAt(e.x, e.y) < 0.5, wounds: w } };
}
/* 무거운 적은 밀리지 않고 통째로 기울었다가 돌아옴: [앞뒤, 옆, 밀린 x, 밀린 y] */
export function reel(e) { const h = live(e); if (!h) return [0, 0, 0, 0]; const v = wave(h.t - 0.02) * D.body * h.power ** 0.5, a = h.ang - e.face; return [-10.3 * v * cos(a), -5.1 * v * sin(a), cos(h.ang) * 6 * v, sin(h.ang) * 6 * v]; }
/* 밀리는 동안 발과 바퀴가 땅을 긁고, 멈추는 자리에 흙이 튐 */
const WHEEL = a => [[0, 0], [-sin(a) * 5, cos(a) * 5], [sin(a) * 5, -cos(a) * 5]], STEP = 3;
function scrape(e, o) {
  const dx = e.x - o.px, dy = e.y - o.py, d = hypot(dx, dy), v = hypot(e.kx, e.ky); o.px = e.x; o.py = e.y; if (FOES[e.kind].heavy || d > 40) return;
  const feet = kindOf(e).feet || WHEEL(o.ang), was = o.slid; o.slid += d;
  if (v > 30) for (let i = floor(was / STEP) + 1; i * STEP <= o.slid; i++) {
    const u = (o.slid - i * STEP) / d; for (const [x, y] of feet) { const X = e.x + x - dx * u, Y = e.y + y - dy * u; press((grassy(X, Y) ? RUT : CUT)[i & 3], X, Y, D.life); }
    if (i % 3 === 0) { const [x, y] = feet[i / 3 % feet.length]; puff(e.x + x, e.y + y, 0, dx / d * 70 + rnd(-30, 30), dy / d * 70 + rnd(-30, 30), rnd(3, 9), rnd(3, 5.5) * o.power ** 0.4, rnd(0.3, 0.5), 3.6); }
  }
  if (!o.done && o.slid > 8 && v < 60) { o.done = true; for (let i = 0; i < 4 * o.power; i++) { const a = o.ang + rnd(-0.7, 0.7), c = cos(a), s = sin(a); puff(e.x + c * 24, e.y + s * 24, 0, c * rnd(40, 90), s * rnd(40, 90), rnd(3, 9), rnd(4, 6), rnd(0.35, 0.55), 3.6); clod(e.x + c * 22, e.y + s * 22, c * rnd(30, 90), s * rnd(30, 90), rnd(60, 130), false, 2); } }
}

/* ---------- 부서질 때까지 남는 상처 ---------- */
function wound(o) {
  const { list } = of(o.e), w = kindOf(o.e), n = list.length, b = o.ang + PI, a = o.ang + PI / 2, off = n ? ((n * 0.618) % 1 - 0.5) * 20 * w.size : 0;
  list.push({ what: o.what, i: o.i, way: o.way, t: S.t, n: o.n, q: o.power, ang: o.ang, at: [cos(b) * w.out + cos(a) * off, sin(b) * w.out + sin(a) * off, (hash(n, 3) - 0.45) * 10 * w.size - w.low], tilt: slant(o) + (hash(n, 8) - 0.5) * 0.3, small: o.what === 'shot' && o.power === 1, set: false });
  const rest = list.filter(q => !q.small); if (rest.length > D.most) list.splice(list.indexOf(rest[0]), 1); /* 총상은 스스로 수를 지키므로 다른 상처를 밀어내지 않음 */
}
/* 장갑이 막은 총탄은 하얗게 긁힌 자국만 남기고 곧 사라짐 */
function graze(o) { const b = o.ang + PI; of(o.e).list.push({ what: 'graze', i: 0, way: 1, t: S.t, n: o.n, q: 1, at: [cos(b) * 40, sin(b) * 40, rnd(-34, -16)], tilt: cos(o.ang) < 0 ? 0.5 : -0.5, life: 1.1, set: false }); }
/* 장갑이 떨어져 나가면 상처도 함께 사라짐 */
export const shed = e => { marks.delete(e); };
/* 상처에서 가끔 새는 불꽃 */
function leak(e, list, dt) {
  for (const o of list.slice(-3)) if (o.see && o.what !== 'graze' && bits.length < MOST) {
    const young = S.t - o.t < 0.5; if (luck() >= dt * (young ? 26 : 7) * D.leak) continue; const H = hotOf(e), a = rnd(0, PI * 2);
    bits.push({ x: e.x + o.see[0], y: e.y + 3, z: 2 - o.see[1], vx: cos(a) * 26, vy: sin(a) * 12, vz: rnd(10, 60), g: 420, t: 0, life: rnd(0.3, 0.5), form: 'dot', w: luck() < 0.4 ? 2 : 1, c: young ? [WHITE, SKY, BLUE] : [H[0], H[1], H[2]] });
  }
}

/* ---------- 흐름 ---------- */
export function impactStep(dt) {
  aside('impact', () => { for (const e of S.foes) { const o = marks.get(e); if (!o) continue; if (o.hit && (o.hit.t += dt) >= 1) o.hit = null; if (o.hit) scrape(e, o.hit); keep(o.list, q => !q.life || S.t - q.t <= q.life); if (!(e.drop > 0)) leak(e, o.list, dt); } });
  aside('impact', () => keep(coming, o => { if ((o.wait -= dt) > 1e-6) return true; o.wait = 0; const { e } = o; if (e.hp > 0 && S.foes.includes(e)) { o.x = e.x + o.ox; o.y = e.y + o.oy; land(o); } return false; }));
  const near = 1 - 0.4 ** (dt * 60); /* 맞은 자리의 빛은 밀리는 몸을 따라감. 칼빛은 그 자리에 남음 */
  keep(hits, o => { if (o.what !== 'cut') { o.x += (o.e.x + o.ox - o.x) * near; o.y += (o.e.y + o.oy - o.y) * near; } return (o.t += dt) < 0.5; });
  keep(bits, p => {
    if ((p.t += dt) > p.life) return false; const f = exp(-(p.form === 'lump' ? 1.2 : 3.2) * dt); p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vx *= f; p.vy *= f; p.vz -= (p.g || 320) * dt; if (p.vr) p.r += p.vr * dt;
    if (p.z < 1) { p.z = 1; p.vz *= -0.35; p.vx *= 0.5; p.vy *= 0.5; p.vr *= 0.4; } return true;
  });
}
export function impactReset() { hits.length = bits.length = coming.length = 0; }
export function listImpact(list) {
  if (!STAGES.impact) return; const own = o => !(o.charge && STAGES.ram); /* 래밍의 고리와 떨어져 나가는 덩어리는 ram 의 껍질과 솟는 땅이 대신함. 꺾이는 몸과 상처와 끌린 자국은 그대로 */
  for (const o of hits) if (own(o)) list.push([o.y + (sin(o.ang) < -0.5 && o.what === 'shot' ? 2 : 26), () => drawHit(o)]); for (const p of bits) if (own(p)) list.push([p.y + (p.form === 'dot' ? 1 : 0), () => drawBit(p)]);
}
/* 검사용: 지금 나온 빛과 조각의 수, 한 적의 상처 */
export const blows = () => ({ hits: hits.length, bits: bits.length }), scarsOf = e => marks.has(e) ? marks.get(e).list : [];
