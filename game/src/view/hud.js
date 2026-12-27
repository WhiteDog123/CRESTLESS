/* 아래 띠 대신 싸움 속에 두는 표시. 규칙과 S 의 값은 읽기만 함. 수치는 data/look.js 의 hud
   라이플의 커서는 탄 세 발인 세 토막의 고리, 사벨의 커서는 마주 선 두 칼날. 바꾸면 하나가 다른 하나로 펴짐
   재장전은 총에서 펼쳐지는 옆판(art/hero-model.js 의 vent), 체력은 맞은 순간에만 발밑에 나타나는 호 */
import { Hero } from '../art/knight.js';
import { vent } from '../art/hero-model.js';
import { DATA, K, TAU, g } from '../core/config.js';
import { MAG } from '../core/moves.js';
import { P } from '../core/tune.js';
import { STAGES } from '../core/stages.js';
import { S } from '../core/state.js';
import { pane } from '../art/shapes.js';
import { ringR } from '../play/player.js';
import { snapTo } from './brush.js';
const { sin, cos, hypot, max, min, round, abs, PI, atan2, exp } = Math, cl = v => max(0, min(1, v)), D = DATA.look.hud;
const EDGE = '#141a2e', W0 = '#ffffff', W1 = '#d8f0ff', B1 = '#8fc8ff', B2 = '#4a94f0', B3 = '#3a6fd8', OFF = '#3d4468', GOLD = '#FAC775', GOLD2 = '#fff0b8', PALE = '#ff6a5e', RED = '#c4303a';

/* ---------- 시계 ---------- */
/* r 갈고리의 반지름, lock 잠긴 정도, kick 쏜 반동, blade 사벨 커서로 바뀐 정도, swap 무기를 바꾼 뒤의 시간 */
const C = {}, A = {}; /* A 체력 호: left 남은 시간, age 맞은 뒤의 시간, red 붉게 남은 자리, at 흰 자리, hp 앞 프레임의 체력 */
export function hudReset() { Object.assign(C, { r: D.rest, lock: 0, kick: 0, fireA: S.fireA, weapon: S.weapon, swap: 9, blade: S.weapon === 2 ? 1 : 0 }); Object.assign(A, { left: 0, age: 0, red: S.hp, at: S.hp, hp: S.hp }); }
hudReset();
export function hudStep(dt) {
  C.swap += dt; if (S.weapon !== C.weapon) { C.weapon = S.weapon; C.swap = 0; }
  if (S.fireA !== C.fireA) { C.fireA = S.fireA; C.kick = 1; }
  C.kick *= exp(-dt * 11); C.blade = S.weapon === 2 ? min(1, C.blade + dt / D.turn) : max(0, C.blade - dt / D.turn);
  C.lock = S.ready ? min(1, C.lock + dt / 0.07) : max(0, C.lock - dt / 0.05);
  /* 조준 중의 반지름은 실제로 퍼지는 반지름과 같고, 다 모이면 한 자리에 딱 멈춤 */
  const aiming = S.weapon === 1 && S.rmb && !S.reload; C.r += ((S.ready ? D.lock : aiming ? max(D.lock, ringR()) : D.rest + C.kick * 7) - C.r) * (1 - exp(-dt * (S.ready ? 60 : aiming ? 45 : 20)));
  arcStep(dt);
}
function arcStep(dt) {
  if (S.hp < A.hp - 0.01) { if (A.left <= 0) A.red = A.hp; A.red = max(A.red, A.hp); A.at = S.hp; A.left = D.stay; A.age = 0; } /* 이어서 맞으면 다시 처음부터 셈 */
  else if (S.hp > A.hp + 0.01) { if (S.t - S.healA < 0.1) A.left = 0; else if (A.left > 0) { A.red = S.hp; A.left = max(A.left, D.stay / 2); } } /* 웨이브 사이의 회복은 보이지 않고, 늦은 패링은 도로 차오른 뒤 사라짐 */
  A.hp = S.hp; if (A.left <= 0) return; A.left -= dt; A.age += dt;
  if (A.at < S.hp) A.at = min(S.hp, A.at + dt * D.refill); if (A.age > D.hold && A.red > A.at) A.red = max(A.at, A.red - dt * D.drain);
}
const loaded = () => S.reload ? cl(1 - S.reload / P.reload) : 1, held = i => i < S.ammo && !S.reload; /* 찬 탄 */
/* 기사를 그리기 전에 부름 */
export const readyVent = () => { vent.at = STAGES.hud && S.reload && !S.dead ? loaded() : null; };
/* 검사가 읽는 값 */
export const peek = () => ({ ...C, arc: { ...A } });

/* ---------- 도트. 언제나 정수 자리에, 짙은 테두리를 둘러 풀밭과 그늘과 돌바닥 어디서나 보이게 ---------- */
const ink = list => { g.fillStyle = EDGE; for (const [x, y, w, k] of list) g.fillRect(x - 1, y - 1, w + 2, k + 2); for (const [x, y, w, k, c] of list) { g.fillStyle = c; g.fillRect(x, y, w, k); } };
const slant = (x, y, w, k, c) => Array.from({ length: k }, (_, i) => [x + round((k - 1 - i) * 0.32), y + i, w, 1, c]);
const arcs = new Map(); /* 둥근 눈금을 이루는 점들 */
function arc(r, a0, a1, wide) {
  const key = [r, round(a0 * 40), round(a1 * 40), wide].join(); let l = arcs.get(key); if (l) return l; l = [];
  for (let y = -r - 2; y <= r + 2; y++) for (let x = -r - 2; x <= r + 2; x++) { const d = hypot(x, y); if (d < r - wide / 2 || d >= r + wide / 2) continue; const a = ((atan2(y, x) - a0) % TAU + TAU) % TAU; if (a <= a1 - a0) l.push([x, y]); }
  if (arcs.size > 900) arcs.clear(); arcs.set(key, l); return l;
}
const put = (l, X, Y, c) => l.map(([x, y]) => [X + x, Y + y, 1, 1, c]);
/* 바꾼 직후에 보이는 무기의 그림 */
const INKS = { W: W0, B: B3, C: '#b5fbff', L: B1, D: '#5f6891' }, PICS = [
  ['.........DDDDDD...................', '..WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW.', '.WWWBBBBBBBWWWWWWWWWWWWWWWWWWWWWWW', 'WWWWBBBBBBBWWDDDDDDDDDDDDDDDDDDDDD', 'WWWWWWWWWWWWDCCCCCCCCCCCCCCCCCCCC.', 'WWW.WWWWWWWWWDDDDDDDDDDDDDDDDDDDDD', 'WW...DDD.DDDDWWWWWWWWWWWWWWWWWWWW.', 'W....DDD..DDD.....................', '.....DD...DDD.....................'],
  ['.....BB...........................', '.....BB..LLLLLLLLLLLLLLLLLLLL.....', 'DDDDDWBLLWWWWWWWWWWWWWWWWWWWWLLL..', 'DWDWDWBWWWWWWWWWWWWWWWWWWWWWWWWWWL', 'DDDDDWBLLWWWWWWWWWWWWWWWWWWWLLL...', '.....BB..LLLLLLLLLLLLLLLLLL.......', '.....BB...........................'],
].map(rows => { const c = pane(36, rows.length + 2), x = c.getContext('2d'); for (const rim of [true, false]) rows.forEach((r, j) => [...r].forEach((m, i) => { if (m === '.') return; x.fillStyle = rim ? EDGE : INKS[m]; if (rim) x.fillRect(i, j, 3, 3); else x.fillRect(i + 1, j + 1, 1, 1); })); return c; });

/* ---------- 커서 ---------- */
/* 라이플: 탄 세 발이 커서를 두른 세 토막. 조준하면 갈고리 셋이 그 틈으로 모이고, 다 모이면 고리가 돌아 틈을 막고 금색으로 잠김 */
const GAP = 0.3, HOOKS = [0, 1, 2].map(i => -PI / 2 + i * TAU / 3);
function rifle(X, Y) {
  const L = [], R = D.ring, hot = C.lock > 0 ? C.lock < 1 ? GOLD2 : GOLD : W0;
  HOOKS.forEach((a, i) => {
    const a0 = a + GAP + C.lock * TAU / 6, wide = TAU / 3 - GAP * 2; L.push(...put(arc(R, a0, a0 + wide, 3), X, Y, held(i) ? S.magFlash ? W0 : W1 : OFF));
    const u = S.reload ? cl(loaded() * MAG - i) : 0; if (u > 0) L.push(...put(arc(R, a0, a0 + wide * u, 3), X, Y, B2));
  });
  if (S.rmb && !S.reload) for (const a of HOOKS) for (let j = 0; j < 9; j++) { const w = j > 5 ? 4 : S.ready ? 3 : 2, d = C.r + j; L.push([X + round(cos(a) * d - w / 2), Y + round(sin(a) * d - w / 2), w, w, hot]); }
  L.push([X - 1, Y - 1, 2, 2, C.lock > 0 ? GOLD2 : W0]); ink(L);
  const u = (0.2 - S.readyT) / 0.13; if (!S.readyT || u > 1) return; const r = 13 + 9 * (1 - (1 - u) ** 2), n = round(6 * (1 - u)) + 1; /* 잠기는 순간 바깥으로 튀는 짧은 금 */
  for (const a of HOOKS) for (let i = 0; i < n; i++) { g.fillStyle = i < 2 ? GOLD2 : GOLD; g.fillRect(round(X + cos(a) * (r + i)), round(Y + sin(a) * (r + i)), 2, 2); }
}
const saber = (X, Y) => ink([...slant(X - 10, Y - 5, 3, 10, W0), ...slant(X + 5, Y - 5, 3, 10, W0), [X - 1, Y - 1, 2, 2, B1]]);
/* 고리의 양옆 두 토막이 곧게 펴지며 두 칼날이 되고, 아래 토막은 가운데 점으로 모임. 되돌릴 때는 거꾸로 */
function between(X, Y) {
  const u = C.blade * C.blade * (3 - 2 * C.blade), L = [], half = TAU / 6 - GAP;
  [-PI / 6, PI / 2, PI * 7 / 6].forEach((m, i) => { const dot = i === 1, c = u > 0.5 ? dot ? B1 : W0 : held(i) ? W1 : OFF, w = dot && u > 0.6 ? 2 : 3; for (let j = 0; j <= 14; j++) {
    const v = j / 14, a = m + (i === 2 ? 1 - 2 * v : 2 * v - 1) * half, y1 = -4 + 8 * v, x1 = (i ? -8 : 7) - y1 * 0.32; /* v는 위에서 아래로 */
    L.push([X + round(cos(a) * D.ring * (1 - u) + (dot ? 0 : x1) * u - w / 2), Y + round(sin(a) * D.ring * (1 - u) + (dot ? 0 : y1) * u - w / 2), w, w, c]); } });
  L.push([X - 1, Y - 1, 2, 2, u > 0.5 ? B1 : W0]); ink(L);
}
/* 싸움 밖의 장면에서 쓰는 커서. 무기와 상관없이 언제나 두 칼날 */
export const drawPointer = () => saber(round(S.mx), round(S.my));
export function drawCursor() {
  const X = round(S.mx), Y = round(S.my); (!C.blade ? rifle : C.blade === 1 ? saber : between)(X, Y);
  if (C.swap < D.name && !S.dead) g.drawImage(PICS[S.weapon - 1], X + 13, Y + 15);
}

/* ---------- 발밑의 체력 호. 사라질 때는 양 끝에서 가운데로 접힘 ---------- */
export function drawVital() {
  if (!STAGES.hud || A.left <= 0 || S.dead || S.scene) return; const X = snapTo(S.x - Hero.CX) + Hero.CX, Y = snapTo(S.y * K - Hero.GY) + Hero.GY + 1, R = 27, L = [], half = 0.5 * (1 - cl(1 - A.left / 0.16) ** 2); /* 기사와 같은 자리에 맞춤 */
  for (let i = 0; i < 110; i++) { const u = (i + 0.5) / 110, part = u * 5 % 1; if (part < 0.09 || part > 0.97 || abs(u - 0.5) > half) continue; const a = PI * (0.93 - 0.86 * u), v = u * 100; L.push([X + round(cos(a) * R), Y + round(sin(a) * R * K), 1, 3, v < A.at ? W0 : v < A.red ? A.age < 0.07 ? PALE : RED : OFF]); }
  if (!L.length) return; const m = g.getTransform(); g.save(); g.translate((round(m.e) - m.e) / m.a, (round(m.f) - m.f) / m.d); ink(L); g.restore();
}
