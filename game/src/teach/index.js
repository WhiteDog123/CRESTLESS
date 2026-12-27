/* 튜토리얼: 빛으로 된 잔상이 곁에서 동작을 보이고, 그 위에 키 그림이 뜸. 해낼 때까지 되풀이하고 해내면 빛 가루로 피어오름
   시범을 한 번 다 보이기 전에는 해내도 세지 않음. 쉬지 않고 움직이는 사람도 무엇을 배우는지 보게 하려는 것(코앞에서 멈추고 기다리는 패링은 빼고)
   scenes/ 의 teach: { save } 로 켬. 켜지 않으면 이 폴더는 불러오지도 않음. save: 해낸 것을 브라우저에 적어 두어 다음에는 보이지 않음
   베기부터는 연습용 허수아비(dummy.js)가 하나씩 솟고, 다 해내면 첫 웨이브가 그대로 시작됨
   게임에 닿는 곳은 STEPS.teach(허수아비, 첫 웨이브를 붙잡기, 첫 패링에서 바라보는 쪽), LAYERS 의 teach, TIME.teach(첫 패링에서 멈추는 시간) 셋이고, 다 해냈으면 셋 모두 아무 일도 하지 않음 */
import { DATA, K, cv, g } from '../core/config.js';
import { LAYERS, STEPS, TIME } from '../core/registry.js';
import { EDGE, ROCKS, S, WAVES, gap, toCome } from '../core/state.js';
import { diff } from '../core/space.js';
import { from, puff } from '../fx/ground.js';
import { saberDrop } from '../fx/saber.js';
import { keys } from '../view/keys.js';
import { Story } from '../story/index.js';
import { ACTS, swap } from './acts.js';
import { aiming } from './aim.js';
import { HIT, STAY, sealed, wave } from './done.js';
import { Dummy, plant, ready, smash } from './dummy.js';
import { RISE, body, cl, gone, loaded, look, rise, trail } from './ghost.js';

const { hypot, atan2, exp, max, min, round, PI } = Math, D = DATA.teach, P = D.parry, ORDER = ['move', 'dash', 'rifle', 'slash', 'parry'] /* 라이플이 먼저: 1번으로 바꾼 뒤라 베기 차례에 2번으로 돌아오는 것까지 배움 */, KEY = 'crestless:teach', WITH = ['rifle', 'slash', 'parry'], READY = 0.3;
const near = (a, b, dt, v) => a + (b - a) * (1 - exp(-v * dt));
let save = false, done = new Set();
/* free 조작을 받고 나서의 시간, due 동작마다 때가 되고 나서의 시간, shown 동작마다 시범을 보인 시간, seen 다 보인 동작, on 지금 보이는 잔상, left 사라지는 잔상들, wins 해낸 자리에서 퍼지는 고리들, grip 첫 패링의 쇠추, rest 다음 허수아비까지 */
const M = { free: 0, walked: 0, due: {}, shown: {}, seen: {}, on: null, left: [], wins: [], grip: null, slow: 1, dim: 0, held: false, parryA: -9, rest: 0, x: 0, y: 0 };
const clear = () => { Object.assign(M, { free: 0, walked: 0, due: {}, shown: {}, seen: {}, on: null, left: [], wins: [], grip: null, slow: 1, dim: 0, parryA: S.parryA, rest: 0, x: S.x, y: S.y }); };
const all = () => done.size === ORDER.length, post = () => S.foes.find(e => e.kind === 'dummy');
/* 배우는 때는 첫 웨이브의 적이 하나도 나오기 전뿐 */
const FULL = Object.values(WAVES[0].spawn || {}).reduce((a, b) => a + b, 0), active = () => S.wave === 0 && !S.dead && !S.scene && toCome() === FULL && S.foes.every(e => e.kind === 'dummy');

function finish(name) {
  if (done.has(name)) return; done.add(name); if (save) try { localStorage.setItem(KEY, JSON.stringify([...done])); } catch {}
  if (M.on && M.on.name === name) leave(true); if (active()) M.wins.push(S.learned = { x: S.x, y: S.y, u: 0, dust: false }); /* 소리는 sound/watch.js 가 S.learned 를 보고 냄 */
}
function leave(won) { const o = M.on; M.on = null; if (o && (won || o.a > 0.05)) M.left.push({ ...o, k: won ? ACTS[o.name].last : o.k, won, u: 0 }); }

/* ---------- 때: 무엇을 보일 차례인지 ---------- */
/* 이동과 대시는 빈 뜰에서, 나머지는 그 동작을 배울 허수아비가 다 솟은 뒤에. 패링은 쇠추가 다가올 때 */
const up = n => { const e = post(); return ready(e) && e.lesson === n; };
const MOMENT = { move: () => true, dash: () => done.has('move'), slash: () => up('slash'), parry: () => !!M.grip, rifle: () => up('rifle') };
const pick = () => active() ? ORDER.find(n => !done.has(n) && MOMENT[n]() && (n === 'parry' || !M.left.some(o => o.won)) /* 앞의 잔상이 다 흩어진 뒤에 */ && M.due[n] >= (D.lag[n] || 0)) : undefined;

/* ---------- 잔상이 설 자리: 볼 것(적, 탄)의 반대쪽 옆. 벽과 뜰의 끝은 피함 ---------- */
/* 시범이 k 초일 때 제자리에서 벗어난 거리 */
const off = (name, k, face) => { const [x, y] = gone(name, k, face), [bx, by] = ACTS[name].back ? gone(name, 9, face) : [0, 0]; return [x - bx, y - by]; };
const free = (name, face, sx, sy) => { const [ox, oy] = off(name, 0, face), x = S.x + sx + ox, y = S.y + sy + oy, [dx, dy] = gone(name, 9, face); return [0, 0.5, 1].every(q => { const u = x + dx * q, v = y + dy * q; return u > EDGE.x0 && u < EDGE.x1 && v > EDGE.y0 && v < EDGE.y1 && ROCKS.every(b => gap(b, u, v) > 12); }); };
function place(name) {
  const A = ACTS[name], at = WITH.includes(name) && post(), face = at ? atan2(at.y - S.y, at.x - S.x) : PI / 4, first = at && at.x < S.x ? 1 : -1, c = Math.cos(face), s = Math.sin(face);
  /* slant: 쏘거나 달리는 길이 기사를 지나지 않게 비스듬히 뒤에 섬. 화면 아래쪽을 먼저 */
  const spots = A.slant ? [-1, 1].map(k => [(-0.6 * c - 0.8 * s * k) * D.side, (-0.6 * s + 0.8 * c * k) * D.side]).sort((a, b) => b[1] - a[1]) : [[first * D.side, 4], [-first * D.side, 4]];
  const [sx, sy] = spots.find(q => free(name, face, ...q)) || spots[0];
  return { face, sx, sy };
}
function show(name) {
  const p = place(name); M.on = { name, ...p, x: S.x + p.sx, y: S.y + p.sy, t: 0, k: 0, a: 0, lit: false };
}
/* 시범 → 서서 기다림 → 다시 시범. 기사가 움직이면 곁을 따라다니고, 해낼 때까지 사라지지 않음. 선 자리가 막히면 반대쪽 옆으로 건너감 */
function demo(o, dt) {
  const A = ACTS[o.name], long = A.long + D.wait, armed = A.armed && S.weapon === A.armed.weapon;
  if (!free(o.name, o.face, o.sx, o.sy) && free(o.name, o.face, -o.sx, o.sy)) o.sx = -o.sx; const v = 1 - exp(-10 * dt); o.x += (S.x + o.sx - o.x) * v; o.y += (S.y + o.sy - o.y) * v;
  const was = o.t, e = post(); const other = o.name === 'slash' && S.weapon !== 2; if (o.swap && !other) o.t = o.cap = 0; o.swap = other; /* 무기를 바꾸면 휘두르는 시범을 처음부터 */
  o.t += dt; if (!other && o.t < A.long) M.shown[o.name] = (M.shown[o.name] || 0) + dt; if (!other && o.t >= A.long || M.shown[o.name] >= A.long) M.seen[o.name] = true; if (armed && o.t < A.armed.from) { o.t = A.armed.from; o.cap = 1; } if (o.t >= long) { Object.assign(o, place(o.name)); /* 허수아비 쪽을 다시 보고 */ o.t -= long; } const w = o.t - A.long; if (A.fire && was < A.fire && o.t >= A.fire && e) { e.turn = 22; e.shake = 1; } /* 시범으로 쏜 빛에도 과녁이 휘둘림 */
  o.k = w < 0 ? o.t : 0; o.a = w < 0 ? min(cl(o.t / 0.16), cl(-w / 0.16)) : cl(w / 0.2); o.cap = o.cap === 1 ? 1 : cl(o.t / 0.16); o.time = w < 0 ? o.t : w > 0.45 && w < 0.85 ? armed ? A.armed.hint : A.hint : armed ? A.armed.from : 0; o.lit = w > 0.45 && w < 0.85;
}

/* ---------- 첫 패링: 허수아비의 쇠추가 코앞에서 멈추고, 누를 때까지 기다림 ---------- */
const stuck = () => !!M.grip && M.grip.stop && !M.grip.press;
function parry(dt) {
  if (S.parryA !== M.parryA) { M.parryA = S.parryA; M.grip = null; finish('parry'); }
  if (done.has('parry')) { M.slow = 1; return; }
  const b = post()?.ball; if (M.grip && M.grip.b !== b) { M.grip = null; if (M.on && M.on.name === 'parry') leave(false); }
  const safe = S.dash > 0 || S.inv > 0 || S.dead || S.stun > 0; if (!M.grip && !safe && b && b.d < P.near) M.grip = { b, stop: false, press: false, u: 0, face: S.face };
  const q = M.grip; if (!q) { M.slow = 1; return; }
  const { d } = q.b, guard = S.parryT > 0 && S.weapon === 2;
  if (!q.stop && !guard && !safe && d < P.stop) { q.stop = true; if (D.dummy.ball.counter) { S.swing = null; S.lmb = S.combo = S.comboT = 0; saberDrop(); } } /* 휘두르던 칼을 놓고 곧바로 막을 수 있게 */
  if (guard) { q.press = true; S.swing = null; S.lmb = 0; if (q.stop) S.parryT = max(S.parryT, 0.1); } else if (q.press && !q.stop) q.press = false;
  if (stuck()) { q.u += dt; S.lastGuard = -9; /* 방금 눌렀더라도 곧바로 다시 받음 */ }
  const to = q.stop ? q.press ? P.go : 0 : max(P.slow, cl((d - 34) / 80)); M.slow = stuck() && (d < 38 || M.slow < 0.06) ? 0 : near(M.slow, to, dt, 26); if (q.press) M.slow = max(M.slow, q.stop ? P.go : 0);
}
/* 멈춘 동안의 잔상: 막는 자세를 거듭 보임 */
function guarding(o, dt) { const v = (M.grip.u + 0.45) % 0.95, on = M.grip.press || v > 0.42; o.a = near(o.a, 1, dt, 16); o.cap = o.a; o.swap = S.weapon !== 2; o.lit = on; o.k = on && !o.swap ? min(ACTS.parry.last, READY + (v - 0.42) * 0.6) : 0; if (M.grip.press) o.k = ACTS.parry.last; o.time = o.k; }

/* ---------- 프레임마다 ---------- */
/* 화면의 시간으로 흐름. 돌려주는 값은 게임의 빠르기 */
TIME.teach = dt => {
  if (Story.at) { if (M.free) clear(); M.x = S.x; M.y = S.y; M.parryA = S.parryA; return 1; }
  M.left = M.left.filter(o => (o.u += dt) < (o.won ? max(RISE, STAY) : 0.15)); M.wins = M.wins.filter(o => (o.u += dt) < STAY); M.dim = near(M.dim, stuck() ? 1 : 0, dt, stuck() ? 10 : 20); if (M.dim < 0.01) M.dim = 0;
  if (all()) { M.slow = 1; return 1; }
  M.free += dt; const step = hypot(S.x - M.x, S.y - M.y); if (M.seen.move && S.moving && !(S.dash > 0) && step < 20) M.walked += step; M.x = S.x; M.y = S.y;
  if (M.walked >= D.walk) finish('move'); if (S.dash > 0 && M.seen.dash) finish('dash'); parry(dt);
  if (S.dead || S.scene) { leave(false); M.due = {}; return M.slow = 1; }
  for (const n of ORDER) if (!done.has(n)) M.due[n] = MOMENT[n]() ? (M.due[n] || 0) + dt : 0;
  const next = pick(); if (M.on && M.on.name !== next) leave(false); if (!M.on && next) show(next);
  if (M.on) (M.on.name === 'parry' ? guarding : demo)(M.on, dt); return M.slow;
};
/* 허수아비는 하나씩: 걷고 대시한 뒤에 솟고, 해낸 순간 부서짐. 다 배우면 첫 웨이브를 놓아줌 */
Dummy.onHit = n => { if (n && M.seen[n] && active()) finish(n); };
function posts(dt) {
  const e = post(); if (!active()) { if (e && !S.dead && !S.scene) S.foes = S.foes.filter(o => o.kind !== 'dummy'); return; } /* 치트키로 건너뛰면 남지 않음 */
  if (e) { M.rest = D.dummy.rest; if (done.has(e.lesson) && !e.out && (e.won = (e.won || 0) + dt) > (e.lesson === 'parry' ? D.dummy.spin : 0)) smash(e); return; } /* 패링은 튕겨 난 쇠추에 휘둘린 다음에 */
  const next = done.has('move') && done.has('dash') && WITH.find(n => !done.has(n)); if (next && !M.left.some(o => o.won) && (M.rest -= dt) <= 0) plant(next);
}
function gate() {
  if (active() && (!all() || post() || M.left.length)) { M.held = true; S.hold = true; } else if (M.held) { M.held = false; if (!STEPS.land) S.hold = false; }
}
function rules(dt) {
  for (const o of M.wins) if (!o.dust && o.u >= HIT) { o.dust = true; from('skid'); for (let i = 0; i < 18; i++) { const a = i / 9 * PI; puff(o.x + Math.cos(a) * 16, o.y + Math.sin(a) * 16, 0, Math.cos(a) * 150, Math.sin(a) * 150, 6, 7, 0.6); } }
  posts(dt); gate(); const q = M.grip; if (!q || done.has('parry') || !(q.stop || q.press)) return;
  const to = atan2(q.b.y - S.y, q.b.x - S.x); q.face += diff(to, q.face) * (q.press ? 1 : 0.3); S.face = S.way = q.face; if (q.press) S.swing = null;
}
/* 멈춘 동안에는 패링과 무기 바꾸기만 받음 */
const OFF = ['Space', 'ShiftLeft', 'ShiftRight', 'KeyR', 'Digit1'], shut = e => { if (S.on && stuck()) { e.preventDefault(); e.stopImmediatePropagation(); } };
cv.addEventListener('keydown', e => { if (OFF.includes(e.code)) shut(e); }, true);
cv.addEventListener('mousedown', e => { if (e.button === 0) shut(e); }, true);

/* ---------- 그림 ---------- */
function paint(list, o) {
  const A = ACTS[o.name], [dx, dy] = off(o.name, o.k, o.face), x = o.x + dx, y = o.y + dy, sy = y * K, end = o.u === undefined ? 0 : o.u, a = o.u === undefined || o.won ? o.a : o.a * (1 - end / 0.15), im = look(o.name, o.k, o.face);
  if (a > 0.02) list.push([y - 0.5, () => { if (o.won) rise(im, x, sy, end, a); else { body(im, x, sy, a); trail(A, o.name, o.k, x, sy, o.face, a); } }]);
  const e = A.fire && !o.won && post(); if (e && a > 0.02) list.push([99999, () => aiming(A, o.k, x, sy, e, a)]);
  const ky = max(S.cy + 34, round(o.y * K) - 84), kx = o.x + (A.apart && !o.swap && (o.u !== undefined || (o.time || 0) >= A.armed.from) ? Math.sign(o.sx) * A.apart : 0); if (o.won) { if (end < STAY) list.push([99999, () => sealed(o.name, end, kx, ky)]); return; } const b = (o.cap || 0) * (o.u !== undefined ? 1 - end / 0.15 : 1);
  if (b > 0.02) list.push([99999, () => { g.globalAlpha = b; keys(o.swap ? swap(o.lit) : A.keys(o.time || 0), kx, ky); g.globalAlpha = 1; }]);
}

/* ---------- 켜기 ---------- */
/* known: 다 해 본 사람으로 시작(검사) */
export const Teach = {
  M, loaded, get done() { return [...done]; }, get slow() { return M.slow; },
  start(o = {}) {
    save = !!o.save; if (o.known) done = new Set(ORDER); if (save) try { done = new Set(JSON.parse(localStorage.getItem(KEY) || '[]').filter(n => ORDER.includes(n))); } catch { done = new Set(); }
    const rest = { ...STEPS }; for (const k in STEPS) delete STEPS[k]; Object.assign(STEPS, { teach: rules }, rest); /* 적이 나오고 쇠추가 닿는 규칙보다 먼저 */
    LAYERS.ground.teach = () => { if (M.dim) { g.globalAlpha = P.dim * M.dim; g.fillStyle = '#10131c'; g.fillRect(S.cx - 60, S.cy - 60, 840, 560); g.globalAlpha = 1; } for (const o of M.wins) wave(o.u, o.x, o.y); };
    LAYERS.depth.teach = list => { if (Story.at) return; for (const o of M.left) paint(list, o); if (M.on) paint(list, M.on); };
    clear(); return loaded;
  },
  /* 처음 하는 사람처럼 다시. from 부터 배우고 그 앞의 것은 해낸 것으로 침. 'none' 이면 모두 해낸 사람 */
  again(from = 'move') { done = new Set(from === 'none' ? ORDER : ORDER.slice(0, ORDER.indexOf(from))); if (save) try { localStorage.setItem(KEY, JSON.stringify([...done])); } catch {} if (M.held) { M.held = false; if (!STEPS.land) S.hold = false; } S.foes = S.foes.filter(e => e.kind !== 'dummy'); clear(); },
};
