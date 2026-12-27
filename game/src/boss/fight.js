import { TAU, Z } from '../core/config.js';
import { FOES } from '../core/registry.js';
import { rad } from '../art/sprite.js';
import { EDGE, ROCKS, S, gap, ramming } from '../core/state.js';
import { clamp, diff, move, pushOut, steer } from '../core/space.js';
import { SOOT, burst, chip, fume, kick, often, ring, smoke, spark } from '../fx/fx.js';
import { bounced, shed } from '../fx/impact.js';
import { blast, fling, shatter } from '../fx/wreck.js';
import { heal, takeHit } from '../play/combat.js';
import { B, BANG, BODY, BURST, CX, DONE, DUST, FIRE, GY, HOTS, ONE, RIM, TWO, again, crash, go, lockOf, next, puff, rim, shot, touch, track } from './core.js';
import { plate } from './look.js';
const { cos, sin, max, PI, min, abs, floor } = Math;

/* 광폭화의 연기, 불티, 돌진할 때 뒤로 뿜는 불길 */
export const fire2 = (e, back, side, z, s, t, up) => { const c = cos(e.face), n = sin(e.face), q = (Math.random() - 0.5) * side; S.bits.push({ x: e.x + c * back - n * q, y: e.y + n * back + c * q, z, vx: -c * 60, vy: -n * 60, vz: up, up: 1, puff: t, c: HOTS[Math.random() * 4 | 0], t, s }); };
function rageStep(e, dt) {
  const hot = e.v.heat > 0.4; often(hot ? 12 : 22, dt, () => fume(e, 74, hot ? 10 : 14, 1, SOOT));
  if (hot) often(22, dt, () => fire2(e, (Math.random() - 0.4) * 120, 34, 45 + Math.random() * 30, 3 + Math.random() * 2, 0.8, 70));
  if (e.state === 'rush') often(80, dt, () => fire2(e, -20 - Math.random() * 40, 34, 40 + Math.random() * 45, 12 + Math.random() * 8, 0.32, 40));
}
export function stepBoss(e, dt) {
  e.flash = max(0, e.flash - dt); if (e.state === 'enter') return;
  const was = e.age; e.age += dt; const at = t => was < t && e.age >= t, c = cos(e.face), s = sin(e.face), dx = S.x - e.x, dy = S.y - e.y; e.gone = e.gone || false;
  if (e.phase === 2 && e.state !== 'die') rageStep(e, dt);
  if (e.state === 'die') return dieStep(e, dt, at);
  if (e.state === 'molt') {
    if (e.age > 0.05 && e.age < 0.6) e.face += diff(PI / 2, e.face) * (1 - Math.exp(-13 * dt)); else if (e.age >= 0.6 && e.age < BURST) e.face = PI / 2;
    if (e.age < BURST - 0.35) often(10, dt, () => fume(e, 70, 12, 1.1, SOOT));
    if (at(BURST)) {
      e.phase = 2; shed(e); kick(16, 0.08); ring(e.x, e.y, 190, '#ffe2c4', 10); ring(e.x, e.y, 120, '#ff9a5c', 7); blast({ x: e.x, y: e.y, kind: 'boss' }, 0.7);
      const w = { kind: 'boss', x: e.x, y: e.y, how: 'gone', age: 0, bits: [], scorch: 0, step: 1 };
      for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + Math.random() * 0.3, v = 170 + Math.random() * 210, p = plate(i % 8); w.bits.push({ ...p, x: e.x + cos(a) * 26, y: e.y + sin(a) * 26, z: 40 + Math.random() * 40, vx: cos(a) * v, vy: sin(a) * v, vz: 130 + Math.random() * 190, r: Math.random() * 6, vr: (Math.random() - 0.5) * 26, low: 5 }); }
      S.wrecks.push(w);
    }
    if (e.age >= DONE) { if (!S.dead) heal(TWO.heal); again(e); } return;
  }
  if (S.dead) { if (e.state !== 'aim') again(e); e.t = 1; return; }
  if (e.stun > 0) { e.stun -= dt; if (Math.random() < dt * 14) smoke(e.x, e.y, 30, '#6d6b5c'); if (e.stun <= 0) { e.stun = 0; e.n = 0; e.phase === 1 ? go(e, 'shoot') : again(e); } return; }
  if (e.state === 'aim') {
    const way = steer(e, 26, 62, 34), to = way ? Math.atan2(way[1], way[0]) : Math.atan2(dy, dx);
    if (e.t > lockOf(e)) { e.face += diff(to, e.face) * (1 - Math.exp(-24 * dt)); e.far = way ? way[2] + 20 : 1e9; }
    spark(e, 1); if ((e.t -= dt) <= 0) { go(e, 'rush'); const R = e.phase === 1 ? ONE : TWO; e.left = min(R.length, e.far); e.ran = 0; e.shots = 0; e.last = false; kick(3, 0); }
  } else if (e.state === 'back') {
    track(e, dt, 14); const d = Math.hypot(dx, dy), px = e.x, py = e.y, hitWall = d < 340 && move(e, -c * 540 * dt, -s * 540 * dt, BODY), bump = rim(e, px, py) || hitWall;
    if ((e.t -= dt) <= 0 || d >= 340 || bump) { go(e, 'still', TWO.still); e.v.spin = 0; }
  } else if (e.state === 'still') { /* 몸은 완전히 멈추고 창끝만 주인공을 좇음 */
    if (e.t > lockOf(e)) track(e, dt, 10);
    if ((e.t -= dt) <= 0) { go(e, 'rush'); e.left = 1e9; e.ran = 0; e.shots = 0; e.last = true; kick(9, 0); ring(e.x, e.y, 90, '#ffe2c4', 7); }
  } else if (e.state === 'rush') {
    const R = e.phase === 1 ? ONE : TWO, d = min(R.speed * dt, e.left), px = e.x, py = e.y; let stop = false;
    if (e.last) { /* 마지막 한 방: 장애물을 꿰뚫고 투기장 끝까지 */
      const X = e.x + c * d, Y = e.y + s * d; e.x = clamp(X, RIM.x0, RIM.x1); e.y = clamp(Y, RIM.y0, RIM.y1); stop = X !== e.x || Y !== e.y;
      if (ROCKS.some(r => abs(r.x - e.x) + abs(r.y - e.y) < 260 && gap(r, e.x, e.y) < 26)) { kick(5, 0); for (let i = 0; i < 3; i++) puff(e.x, e.y, 30, 10 + Math.random() * 14, 0.5, DUST, 110); }
      if (stop) pushOut(e, BODY);
    } else { const w = move(e, c * d, s * d, BODY); stop = !!w && w.x * c + w.y * s < -0.35 || rim(e, px, py); }
    e.left -= d; e.ran += d; S.marks.push({ x: e.x, y: e.y, a: e.face, t: 2.5, hot: e.phase === 2, old: 'weight' }); spark(e, 3);
    if (e.phase === 2) while (e.shots < TWO.shots && e.ran >= (e.shots + 0.5) * TWO.length / TWO.shots) { e.shots++; shot(e, 26, 0, e.face + PI / 2, TWO.shotSpeed); shot(e, -26, 0, e.face - PI / 2, TWO.shotSpeed); }
    if (!e.hit && touch(e)) {
      if (ramming() && S.dx * c + S.dy * s < 0.3) crash(e);
      else {
        const ph = e.phase, topple = () => { if (e.phase !== ph || e.state === 'die' || e.state === 'molt') return; e.stun = B.stun; e.v.fall = S.t; go(e, 'rest'); kick(10, 0.12); ring(e.x, e.y, 120, '#FAC775', 9); bounced(e); };
        const r = takeHit(Math.atan2(py - S.y, px - S.x), B.damage, 45, topple); if (r !== 'miss') e.hit = true; if (r === 'parry') return topple();
      }
      if (e.state !== 'rush') return;
    }
    if (stop) { burst(e.x + c * 40, e.y + s * 40, Z, 18, '#a5a083', 280); ring(e.x + c * 40, e.y + s * 40, 60, '#EFEFEF', 5); kick(7, 0.03); }
    if (stop || e.left <= 0) next(e);
  } else if (e.state === 'rest') { if ((e.t -= dt) <= 0) go(e, 'shoot'); }
  else if (e.state === 'heat') { often(46, dt, () => puff(e.x, e.y, 26, 9 + Math.random() * 10, 0.8, ['#d9d6c8', '#b8b5a6', '#f1efe6'], 26)); if ((e.t -= dt) <= 0) again(e); }
  else if (e.state === 'shoot') {
    const q = e.age - 0.4, p = was - 0.4, tick = (gap0, off) => floor((q - off) / gap0) > floor((p - off) / gap0) && q >= off; track(e, dt, 7);
    if (q > 0 && q < FIRE.time) {
      if (tick(FIRE.gap, 0.05)) { const i = floor((q - 0.05) / FIRE.gap) % 2 ? -1 : 1, x = e.x - s * i * 31 + c * 50, y = e.y + c * i * 31 + s * 50; e.v.fire = i; e.shotAt = S.t; shot(e, i * 31, 50, Math.hypot(dx, dy) > 90 ? Math.atan2(S.y - y, S.x - x) : e.face, FIRE.speed); }
      if (tick(FIRE.fanGap, FIRE.fanGap / 2)) { ring(e.x + c * 40, e.y + s * 40, 50, '#ffd3ae', 5); kick(3, 0); for (let i = 0; i < FIRE.fan; i++) shot(e, 0, 40, e.face + rad(FIRE.spread) * (FIRE.fan > 1 ? i / (FIRE.fan - 1) - 0.5 : 0), FIRE.fanSpeed); }
    }
    if (q >= FIRE.time + 0.35) again(e);
  }
}
/* 죽음: 창이 느려지다 멈추고 땅을 짚음 → 정적 → 빛이 샘 → 대폭발 → 창 조각이 꽂힘 */
function dieStep(e, dt, at) {
  if (e.age < 2.1) often(34 * (1 - e.age / 2.1), dt, () => chip({ x: e.x + cos(e.face) * 60, y: e.y + sin(e.face) * 60 }, 58, HOTS, 80, 1 + Math.random() * 3, 0.45));
  often(9, dt, () => fume(e, 74, 12, 1.2, SOOT));
  if (at(1.95)) { kick(4, 0); for (let i = 0; i < 14; i++) puff(e.x + cos(e.face) * 160, e.y + sin(e.face) * 160, 12, 8 + Math.random() * 7, 0.6, DUST, 60); }
  if (!at(BANG)) return;
  if (!e.look) FOES.boss.look(e); /* 한 번도 그려지지 않은 채 죽었을 때 */
  const w = { kind: 'boss', x: e.x, y: e.y, ang: e.face, how: 'gone', age: 0, bits: [], scorch: 0, step: 1 };
  fling(w, shatter(e.look.img[0], 26, CX, GY, 14, e.look.bare), e.face, 270, 330); blast(w, 2.1); blast(w, 1.4); S.wrecks.push(w); kick(20, 0.03); S.white = 0.1; ring(e.x, e.y, 260, '#ffe2c4', 14, 'blast');
  let to = null; for (let k = 0; k < 40 && !to; k++) { const a = e.face + (Math.random() - 0.5) * (1 + k * 0.2), r = 120 + Math.random() * 60, x = clamp(e.x + cos(a) * r, EDGE.x0 + 20, EDGE.x1 - 20), y = clamp(e.y + sin(a) * r, EDGE.y0 + 60, EDGE.y1 - 20); if (ROCKS.every(o => gap(o, x, y) > 14)) to = { x, y }; }
  to = to || { x: e.x, y: e.y }; S.spear = { x0: e.x, y0: e.y, x1: to.x, y1: to.y, t: 0, r: -168 }; e.done = true;
}
export function spearStep(dt) { const o = S.spear; if (!o) return; const was = o.t; o.t += dt; const u = min(1, o.t / 1.35); o.x = o.x0 + (o.x1 - o.x0) * u; o.y = o.y0 + (o.y1 - o.y0) * u; if (was < 1.35 && o.t >= 1.35) { kick(7, 0); ring(o.x, o.y, 46, '#a5a083', 6); for (let i = 0; i < 16; i++) puff(o.x, o.y, 10, 7 + Math.random() * 8, 0.6, DUST, 70); } }
