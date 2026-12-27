/* 연습용 허수아비: 적의 자리(FOES.dummy)에 꽂혀 베기와 사격의 진짜 판정을 받지만 기사를 다치게 하지 않고, 해낼 때까지는 부서지지 않음
   땅에서 솟고(rise), 맞으면 돌고, 해낸 순간 조각나 흩어짐(smash). 곁으로 옮겨 솟을 때는 땅으로 들어감(leave). 쇠추(e.ball)는 기사와의 거리로만 다가오고, 닿을 때 패링 판정을 부름. 수치는 data/teach.js 의 dummy */
import { DATA, K, g } from '../core/config.js';
import { FOES } from '../core/registry.js';
import { EDGE, KIND, ROCKS, Ruin, S, gap } from '../core/state.js';
import { diff } from '../core/space.js';
import { burst, chip, kick, ring } from '../fx/fx.js';
import { fling, shatter } from '../fx/wreck.js';
import { from, puff } from '../fx/ground.js';
import { bang } from '../fx/bang.js';
import { flare, white } from '../fx/rifle.js';
import { snapTo, stamp } from '../view/brush.js';
import { Hero } from '../art/knight.js';
import { pane } from '../art/shapes.js';
import { LOW, STRAW, dummy } from '../art/dummy.js';
import { takeHit } from '../play/combat.js';

const { PI, atan2, cos, exp, hypot, max, min, round, sin } = Math, D = DATA.teach.dummy, B = D.ball, TALL = 90, cl = v => max(0, min(1, v)), TURN = 2.5; /* 쇠추가 물러나 있는 각도 */
KIND.dummy = { hp: 99, r: D.radius, radius: D.radius };

/* ---------- 설 자리: 기사와의 사이가 트인 쪽. 사격은 화면에 들도록 가로로 ---------- */
const NEAR = [1, 3, 0, 4, 7, 5, 2, 6].map(v => v * PI / 4), FAR = [0, 1, 0.12, 0.88, -0.12, -0.88, 0.25, 0.75, -0.25, -0.75, 0.5, -0.5].map(v => v * PI);
function place(name) {
  const far = D.at[name], list = name === 'rifle' ? FAR : NEAR, ok = (a, q, wide) => { const x = S.x + cos(a) * q, y = S.y + sin(a) * q; return x > EDGE.x0 + 20 && x < EDGE.x1 - 20 && y > EDGE.y0 + 10 && y < EDGE.y1 - 10 && ROCKS.every(o => gap(o, x, y) > wide); };
  const lane = (a, q) => { for (let v = 24; v < q; v += 12) if (!ok(a, v, 22)) return false; return ok(a, q, 34); };
  for (const k of [1, 0.8]) for (const a of list) if (lane(a, far * k)) return [a, far * k];
  return [list.find(a => ok(a, far, 24)) ?? list[0], far];
}
export function plant(name) {
  const [a, d] = place(name), face = a + PI, e = { kind: 'dummy', lesson: name, x: S.x + cos(a) * d, y: S.y + sin(a) * d, hp: 99, face, state: 'move', t: 0, cd: 9, side: 1, stun: 0, flash: 0, kx: 0, ky: 0, fly: 0, push: 0, drop: 0, shotAt: -9, go: 0, wait: 0, flipA: -9, age: 0, out: 0, ang: a, arm: face + TURN, turn: 0, shake: 0, ball: null, back: 0, next: B.first, lost: 0 };
  S.foes.push(e); dust(e); kick(3, 0); return e;
}
function dust(e) { from('skid'); for (let i = 0; i < 16; i++) { const a = i / 8 * PI; puff(e.x + cos(a) * 14, e.y + sin(a) * 14, 0, cos(a) * 90, sin(a) * 90, 8, 9, 0.7); } }
const leave = e => { if (!e.out) { e.out = 0.0001; e.ball = null; } };
/* 해낸 순간: 잠깐 멈췄다가 나무와 쇠와 지푸라기로 흩어짐. 조각은 잔해(fx/wreck.js)가 날리지만 불꽃과 그을음은 없음 */
export function smash(e) {
  if (!e.look) FOES.dummy.look(e); const w = { kind: 'dummy', how: 'break', x: e.x, y: e.y, ang: e.ang, img: e.look.img[0], bare: null, age: 0, bits: [], scorch: 0, step: 0 }, none = pane(1, 1);
  fling(w, shatter(w.img, 13).map(p => ({ ...p, glow: none })), e.ang, ...(B.counter && e.lesson === 'parry' ? [230, 340] : [120, 200])); S.wrecks.push(w); if (S.wrecks.length > 16) S.wrecks.shift();
  burst(e.x, e.y, 34, 34, STRAW[0], 260); burst(e.x, e.y, 34, 14, STRAW[1], 190); for (let i = 0; i < 12; i++) chip(e, 34, ['#86644a', '#b08c68'], 90 + Math.random() * 150, 2 + Math.random() * 2, 0.5 + Math.random() * 0.4); dust(e); kick(7, D.stop); if (B.counter && e.lesson === 'parry') grand(e, w); e.ball = null; e.out = D.sink;
}
/* counter: 패링으로 해냈을 때만 크게 터짐. 둔한 타격과 견주어 어느 쪽이 정답인지 알게 */
function grand(e, w) {
  bang({ ...w, how: 'overload' }); kick(13, 0.16); ring(e.x, e.y, 150, '#ffffff', 9); ring(e.x, e.y, 95, '#FAC775', 6);
  burst(e.x, e.y, 34, 40, '#FAC775', 420); burst(e.x, e.y, 34, 26, '#ffffff', 520); for (let i = 0; i < 14; i++) chip(e, 34, [...STRAW], 220 + Math.random() * 260, 3 + Math.random() * 3, 0.6 + Math.random() * 0.5);
}
export const ready = e => !!e && !e.out && e.age > D.rise;

/* ---------- 쇠추 ---------- */
const away = e => hypot(e.x - S.x, e.y - S.y), inReach = e => { const d = away(e); return d > B.reach[0] && d < B.reach[1]; };
const parrying = () => S.parryT > 0 && S.weapon === 2 && !S.swing && !S.stun;
/* counter: 때리면 팔이 밀려 한 바퀴 돌고, 그 힘으로 쇠추가 기사에게 돌아옴. 때리려는 버릇이 그대로 패링할 때가 됨 */
function answer(e, ang) {
  e.shake = 0.35; from('skid'); for (let i = 0; i < 4; i++) puff(e.x, e.y, 0, cos(ang + i - 1.5) * 60, sin(ang + i - 1.5) * 60, 5, 5, 0.4);
  if (S.swing) { S.vx = -cos(ang) * 90; S.vy = -sin(ang) * 90; } /* 칼이 둔하게 밀림. 쇠추가 올 틈도 생김 */
  if (!ready(e) || e.back || e.ball || e.next > 8 || away(e) > B.reach[1]) return; e.back = B.counter; e.turn = 0;
}
/* 쇠추가 기사의 몸에 가리지 않을 만큼 떨어뜨림 */
function shove(e) { const d = away(e), a = atan2(S.y - e.y, S.x - e.x); if (d < D.at.parry && !(S.dash > 0)) { const v = min(260, (D.at.parry - d) * 14); S.vx = cos(a) * v; S.vy = sin(a) * v; } }
function comeBack(e, dt) {
  shove(e);
  const to = atan2(S.y - e.y, S.x - e.x), u = cl(1 - (e.back -= dt) / B.counter); e.face = to; e.arm = to + TURN + 2 * PI * (1 - u * u); if (e.back > 0) return;
  e.back = 0; e.ball = { d: B.from, a: to + PI, x: e.x, y: e.y, back: true };
}
function swing(e, dt) {
  if (e.back) return comeBack(e, dt);
  const to = atan2(S.y - e.y, S.x - e.x), b = e.ball;
  if (b && !(b.back ? away(e) < B.reach[1] + 30 : inReach(e))) { e.ball = null; e.turn = 6; e.next = B.again; return; } /* 달아나면 헛돎 */
  if (b) {
    if (b.back) shove(e);
    b.d -= B.speed * dt; b.a = to + PI; b.x = S.x + cos(b.a) * b.d; b.y = S.y + sin(b.a) * b.d; e.face = to; e.arm = to + cl((b.d - 40) / 76) * TURN;
    if (b.d > 24) return; e.ball = null; e.next = B.again;
    if (parrying() && takeHit(b.a, 0, 0) === 'parry') { e.turn = 24; e.shake = 1; e.next = 9; } else e.turn = 6; /* 못 막아도 다치지 않고 지나감 */
    return;
  }
  e.face += diff(to, e.face) * (1 - exp(-6 * dt));
  if (Math.abs(e.turn) < 1) { const back = cl(1 - e.next / B.wind) * 0.5; e.turn = 0; e.arm += diff(e.face + TURN + back, e.arm) * (1 - exp(-8 * dt)); } /* 치기 앞서 뒤로 당김 */
  if (S.dash > 0 || S.inv > 0 || S.swing && !B.counter || !inReach(e)) { e.next = max(e.next, B.wind); e.lost = inReach(e) ? 0 : e.lost + dt; if (e.lost > D.lost) leave(e); return; }
  e.lost = 0; if ((e.next -= dt) <= 0) e.ball = { d: B.from, a: to + PI, x: e.x, y: e.y };
}

/* 맞은 것을 튜토리얼(index.js)에 알림: slash(다 솟은 뒤에 맞은, 이어 벤 세 번째), rifle(모아 쏜 한 발) */
export const Dummy = { onHit: () => {} };
FOES.dummy = {
  top: STRAW[0], flash: [255, 214, 130], arc: '#ffffff', hot: ['#ffffff', STRAW[0], '#b8a677', STRAW[1]], plate: ['#b8a677', '#86644a'], shot: STRAW, foot: null, wounds: { plate: '2' },
  stays: e => e.out < D.sink, bump() {},
  hit(e, dmg, ang, push, type) {
    if (e.out) return; if (B.counter && e.lesson === 'parry') return answer(e, ang);
    const strong = type === 'impact'; e.hp -= dmg; flare(e); e.shake = 1; e.ang = ang; if (e.lesson !== 'parry') e.turn = (strong ? 24 : type === 'cut' ? 13 : 7) * (sin(ang - e.arm) < 0 ? -1 : 1);
    burst(e.x, e.y, 34, strong ? 18 : 7, STRAW[0], 190); Dummy.onHit(type === 'cut' ? S.swing && S.swing.i === 2 && ready(e) ? 'slash' : '' : strong && !S.boost ? 'rifle' : '');
  },
  step(e, dt) {
    e.hp = 99; e.age += dt; e.flash = max(0, e.flash - dt); e.push = max(0, e.push - dt); e.fly = e.kx = e.ky = 0; e.shake = max(0, e.shake - dt * 4.5); e.arm += e.turn * dt; e.turn *= exp(-1.6 * dt);
    if (e.out) { const was = e.out; e.out += dt; if (was < D.sink / 2 && e.out >= D.sink / 2) dust(e); return; }
    if (e.lesson === 'parry' && ready(e)) swing(e, dt);
  },
  look(e) { Ruin.foe(e, S.t, KIND.dummy, () => ({ parts: dummy({ face: e.face, arm: e.arm, twist: sin(S.t * 2) * 3, jolt: e.shake * sin(S.t * 60) * 5 }), yaw: 0 }), { pale: e.flash > 0 || white(e) }); },
  show(e) { const x = e.x - S.cx, y = e.y * K - S.cy; if (!e.look || x > -110 && x < 790 && y > -90 && y < 530) this.look(e); },
  under(e) { g.globalAlpha = e.out ? 1 - cl(e.out / D.sink * 1.4 - 0.4) : cl(e.age / 0.4); stamp(e.look.img[1], e.x, e.y); g.globalAlpha = 1; },
  draw(e) {
    const down = round(TALL * (e.out ? cl((e.out / D.sink - 0.5) * 2) ** 2 : (1 - cl(e.age / D.rise)) ** 3)), high = Hero.GY + LOW - down; if (high < 4) return;
    g.drawImage(e.look.img[0], 0, 0, Hero.N, high, snapTo(e.x - Hero.CX) + round(e.shake * sin(S.t * 60) * 2.5), snapTo(e.y * K - Hero.GY) + down, Hero.N, high);
  },
};
