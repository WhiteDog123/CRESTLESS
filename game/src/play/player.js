import { Hero } from '../art/knight.js';
import { DATA, K, MH, MW, TAU, USE_STAMINA, Z } from '../core/config.js';
import { P } from '../core/tune.js';
import { CRIT, MAG, PARRY_AGAIN, RAM_AT, SPUN, SW } from '../core/moves.js';
import { FOES } from '../core/registry.js';
import { EDGE, KIND, S, focus, ramming } from '../core/state.js';
import { aim, clamp, diff, move, ray } from '../core/space.js';
import { burst, kick, ring } from '../fx/fx.js';
import { bolt, flightOf, flying } from '../fx/rifle.js';
import { shoot } from '../fx/shot.js';
import { rammed } from '../fx/ram.js';
import { slammed } from '../fx/strike.js';
import { ATTACK, hitFoe, lateParry } from './combat.js';

const spend = n => {
  if (!USE_STAMINA) return true;
  if (S.stam < n) { S.stamFlash = 0.3; return false; }
  S.stam -= n; S.stamWait = 0.4; return true;
};
export const startReload = () => { if (!S.reload && S.ammo < MAG) S.reload = P.reload; };
const PALE = ['shot', '#d8f0ff', '#8fc8ff']; /* 기사의 빛은 흰색과 파랑 */
export function fire() {
  if (S.fireCd > 0 || S.dash > 0) return;
  if (S.reload) { S.lmb = 0; return; }
  const crit = S.rmb && S.bloom <= CRIT, a = aim();
  const rr = crit ? 0 : ringR() * Math.sqrt(Math.random()), th = Math.random() * TAU;
  const tx = a.x + Math.cos(th) * rr, ty = a.y + Math.sin(th) * rr / K;
  const ang = Math.atan2(ty - S.y, tx - S.x), c = Math.cos(ang), s = Math.sin(ang);
  const n = Math.hypot(c, s * K), ux = c / n, uy = s * K / n;
  const wall = ray(S.x, S.y, c, s, 1100);
  let end = wall.t;
  const hits = [];
  for (const e of S.foes) {
    if (e.drop > 0) continue;
    const ex = e.x - S.x, ey = (e.y - S.y) * K, along = ex * ux + ey * uy;
    if (along > 0 && along / n < wall.t && Math.abs(ex * uy - ey * ux) < KIND[e.kind].r + (crit ? 12 : 4)) hits.push([along, e]);
  }
  hits.sort((p, q) => p[0] - q[0]);
  if (!crit && hits.length) { hits.length = 1; end = hits[0][0] / n; }
  S.fireA = S.t; S.fireCrit = crit;
  const from = end > 70 ? Hero.muzzle(S, ramming()) : [c * Math.min(26, end), s * Math.min(26, end), Z];
  if (!crit) for (const [, e] of hits) flying(flightOf(from, S.x + c * end, S.y + s * end), () => hitFoe(e, DATA.player.rifleDamage, ang, 120, ATTACK.rifle));
  else for (const [, e] of hits) {
    hitFoe(e, DATA.player.aimedDamage, ang, 420, ATTACK.aimed);
    ring(e.x, e.y, 80, '#FAC775', 8, 'shot'); burst(e.x, e.y, Z, 14, '#FAC775', 340, PALE);
  }
  if (wall.rock && end === wall.t) burst(S.x + c * end, S.y + s * end, Z, crit ? 16 : 5, crit ? '#FAC775' : '#9FE1CB', crit ? 300 : 160, PALE, !crit && 'rifle');
  S.beams.push({ x1: S.x + from[0], y1: S.y + from[1], z1: from[2], x2: S.x + c * end, y2: S.y + s * end, crit, t: crit ? 0.26 : 0.12, m: crit ? 0.26 : 0.12 });
  if (crit) shoot(S.beams.at(-1), hits.map(([, e]) => [e.x, e.y])); else bolt(S.beams.at(-1), hits.length ? hits[0][1] : null, wall.rock && end === wall.t);
  S.vx -= c * (crit ? 260 : 70); S.vy -= s * (crit ? 260 : 70);
  kick(crit ? 8 : 2, crit ? (hits.length ? 0.1 : 0.04) : 0);
  S.ammo--; S.fireCd = P.fireGap; S.bloom = 1; S.lmb = 0;
  if (!S.ammo) startReload();
}
export function slash() {
  if (S.dash > 0 || (S.swing && S.swing.t < S.swing.d.t * (S.swing.d.spin ? SPUN : 1))) return;
  const i = S.comboT > 0 || S.swing ? S.combo : 0, d = SW[i];
  S.lmb = 0;
  if (!spend(d.cost)) return;
  S.swing = { d, i, t: 0, a: S.face, hit: new Set() }; S.guard = false; S.parryT = 0;
  S.combo = (i + 1) % 3; S.comboT = 0;
  S.vx += Math.cos(S.face) * (i === 2 ? 420 : 240); S.vy += Math.sin(S.face) * (i === 2 ? 420 : 240);
}
export function guardPress() {
  S.swing = null;
  const ready = S.t - S.lastGuard > PARRY_AGAIN; if (ready) S.parryT = P.parry;
  S.lastGuard = S.t; if (ready) lateParry();
}
export function ram() {
  for (const e of S.foes) {
    if (!S.boost) return;
    const dx = e.x - S.x, dy = e.y - S.y, d = Math.hypot(dx, dy) || 1, R = KIND[e.kind].r;
    if (e.drop > 0 || e.hp <= 0 || d > R + 30 || (dx * S.dx + dy * S.dy) / d < -0.2) continue;
    const a = Math.atan2(dy / d + S.dy, dx / d + S.dx);
    const foe = FOES[e.kind]; if (foe.rammed && foe.rammed(e)) continue;
    if (ramming()) {
      hitFoe(e, P.ram, a, 700, ATTACK.ram); slammed(); rammed(e, foe.heavy);
      if (!foe.heavy) { e.fly = 0.5; if (e.state !== 'move') { e.state = 'move'; e.cd = 0.8; } }
      const old = e.hp > 0 && 'impact'; ring(e.x, e.y, 95, '#FAC775', 9, ['ram', old]); burst(e.x, e.y, Z, 18, '#FAC775', 380, ['ram', '#FFFFFF', '#8fc8ff'], old); kick(11, 0.09);
      if (e.hp > 0) { S.boost = false; S.slide = 0.25; S.vx = -S.dx * 160; S.vy = -S.dy * 160; S.inv = Math.max(S.inv, 0.3); }
    } else if (!foe.heavy && e.state !== 'rush' && !(e.push > 0)) {
      e.push = 0.3; e.kx = Math.cos(a) * 300; e.ky = Math.sin(a) * 300; burst(e.x, e.y, Z, 3, '#a5a083', 120); kick(2, 0);
    }
  }
}
export function dash() {
  if (S.dead || S.scene || focus() || S.stun > 0 || S.dash > 0 || S.dashCd > 0 || !spend(22)) return;
  let [ix, iy] = input();
  if (!ix && !iy) { ix = Math.cos(S.face); iy = Math.sin(S.face); }
  S.dx = ix; S.dy = iy; S.boost = false; S.dash = S.dashLen = P.dashTime; S.dashCd = P.dashTime + P.dashCool;
  S.swing = null; S.parryT = 0; S.bloom = 1; kick(2, 0);
}
export function equip(n) {
  if (S.weapon === n) return;
  S.weapon = n; S.swing = null; S.parryT = 0; S.bloom = 1; S.lmb = 0; S.combo = 0; S.comboT = 0;
}
export function input() {
  const k = S.keys, x = k.has('KeyD') - k.has('KeyA'), y = k.has('KeyS') - k.has('KeyW'), n = Math.hypot(x, y) || 1;
  return [x / n, y / n];
}
const afterimage = (t, old) => { if (S.t - S.ghostT > 0.028) { S.ghostT = S.t; S.ghosts.push({ x: S.x, y: S.y, t, old }); } };
export const held = () => ['Space', 'ShiftLeft', 'ShiftRight'].some(k => S.keys.has(k));
export const ringR = () => S.weapon === 1 && S.rmb ? 5 + S.bloom * 36 : P.hip;
export function playerStep(dt, dec) {
  if (USE_STAMINA && !S.stamWait) S.stam = Math.min(100, S.stam + P.regen * dt);
  if (S.reload) { dec('reload'); if (!S.reload) { S.ammo = MAG; S.magFlash = 0.25; } }
  const a = aim(), [ix, iy] = input(), moving = !!(ix || iy);
  if (S.swing && S.swing.d.spin && S.swing.t >= S.swing.d.t * SPUN && (moving || S.rmb)) S.swing = null;
  S.moving = moving; S.run += Math.hypot(S.vx, S.vy) * dt;
  if (S.boost || S.dash > 0) S.way = Math.atan2(S.dy, S.dx);
  else if (moving) S.way += diff(Math.atan2(S.vy, S.vx), S.way) * (1 - Math.exp(-24 * dt));
  else S.way = S.face;
  if (!S.swing) S.face = Math.atan2(a.y - S.y, a.x - S.x);
  const aiming = S.weapon === 1 && S.rmb && !S.stun;
  S.guard = S.weapon === 2 && S.rmb && !S.swing && !S.dash && !S.stun;

  if (S.dash > 0) {
    const use = Math.min(dt, S.dash), v = P.dashDist / P.dashTime;
    move(S, S.dx * v * use, S.dy * v * use, 16); dec('dash');
    afterimage(0.2, 'dash');
    S.vx = S.dx * P.speed; S.vy = S.dy * P.speed;
    if (!S.dash && held() && S.stam > 0) { S.boost = true; S.pow = 0; S.turnS = 0; ring(S.x, S.y, 34, '#B5D4F4', 4); }
  } else if (S.boost) {
    let q = Math.atan2(S.dy, S.dx), bend = 0;
    if (moving) { const d = diff(Math.atan2(iy, ix), q), m = P.turn * dt, w = Math.max(-m, Math.min(m, d)); q += w; bend = m ? w / m : 0; S.pow -= Math.abs(w) * 0.6; }
    S.turnS += (bend - S.turnS) * (1 - Math.exp(-14 * dt));
    const was = S.pow >= RAM_AT, v = P.boost + (P.boostMax - P.boost) * Math.max(0, S.pow);
    S.pow = clamp(S.pow + dt * RAM_AT / Math.max(0.05, P.ramReady - P.dashTime - 0.02), 0, 1);
    if (!was && ramming()) { ring(S.x, S.y, 60, '#FAC775', 6, 'ram'); kick(3, 0); }
    S.dx = Math.cos(q); S.dy = Math.sin(q);
    S.vx = S.dx * v; S.vy = S.dy * v;
    const hit = move(S, S.vx * dt, S.vy * dt, 16);
    if (hit) {
      const into = S.dx * hit.x + S.dy * hit.y;
      let tx = S.dx - into * hit.x, ty = S.dy - into * hit.y, n = Math.hypot(tx, ty);
      const corner = (S.x <= EDGE.x0 || S.x >= EDGE.x1) && (S.y <= EDGE.y0 || S.y >= EDGE.y1);
      if (into < 0) S.pow = Math.max(0, S.pow - 0.05 + into * 0.8);
      if (into < 0 && !corner) {
        if (n < 0.15) {
          const mx = hit.b ? hit.b.x : MW / 2, my = hit.b ? hit.b.y : MH / 2, e = Math.sign((S.x - mx) * -hit.y + (S.y - my) * hit.x) * (hit.b ? 1 : -1) || 1;
          tx = -hit.y * e; ty = hit.x * e; n = 1;
        }
        S.dx = tx / n; S.dy = ty / n;
      }
    }
    if (S.pow > 0.5) afterimage(0.12);
    ram();
    if (USE_STAMINA) { S.stam = Math.max(0, S.stam - P.boostUse * dt); S.stamWait = 0.4; }
    S.bits.push({ x: S.x - S.dx * 16, y: S.y - S.dy * 16, z: 3, vx: -S.dx * 90 + (Math.random() - 0.5) * 110, vy: -S.dy * 90 + (Math.random() - 0.5) * 110, vz: 40 + Math.random() * 50, c: '#9a9474', old: 'boost', t: 0.25, s: 2 + Math.random() * 3 });
    if (Math.random() < dt * 45) { const e = Math.random() < 0.5 ? 1 : -1, v = 60 + Math.random() * 90; S.bits.push({ x: S.x - S.dy * e * 10, y: S.y + S.dx * e * 10, z: 4, vx: -S.dy * e * v, vy: S.dx * e * v, vz: 110 + Math.random() * 90, c: Math.random() < 0.6 ? '#98a05c' : '#6f7a40', old: 'boost', t: 0.5, s: 2 }); }
    if (S.boost && (!held() || S.stam <= 0 || S.stun)) { if (S.stam <= 0) S.stamFlash = 0.3; S.boost = false; S.slide = 0.35; }
  } else {
    const m = P.speed * (S.stun ? 0.15 : aiming ? P.aimMove : S.guard ? 0.5 : S.swing ? 0.35 : 1), f = 1 - Math.exp(-(S.slide > 0 ? 6 : S.inv > 0 ? 10 : 20) * dt);
    S.vx += (ix * m - S.vx) * f; S.vy += (iy * m - S.vy) * f;
    move(S, S.vx * dt, S.vy * dt, 16);
  }

  if (aiming) {
    const shaky = S.moved > 1 ? S.moved * 0.006 * P.mouse : 0;
    S.bloom += shaky + (moving || S.dash > 0 || S.boost ? P.grow * dt : shaky ? 0 : -dt / P.shrink);
    S.bloom = Math.max(0, Math.min(1, S.bloom));
  } else S.bloom = 1;
  S.moved = 0;
  const ready = aiming && S.bloom <= CRIT && !S.reload;
  if (ready && !S.ready) S.readyT = 0.2;
  S.ready = ready;

  const w = S.swing;
  if (w) {
    w.t += dt * P.swing;
    const u = w.t / w.d.t * 1.55, swept = u < 1 ? u * u * (3 - 2 * u) * 720 : 720;
    if (w.d.spin ? u < 1.05 : w.t > w.d.t * 0.25) for (const e of S.foes) {
      if (w.hit.has(e) || e.drop > 0) continue;
      const q = Math.atan2(e.y - S.y, e.x - S.x);
      if (Math.hypot(e.x - S.x, e.y - S.y) < w.d.r + KIND[e.kind].r && (w.d.spin ? swept + 40 >= (((w.a - q) * 360 / TAU + 84) % 360 + 360) % 360 : Math.abs(diff(q, w.a)) < w.d.arc / 2 + 0.25)) {
        w.hit.add(e); hitFoe(e, w.d.dmg, q, w.d.dmg > 1 ? 420 : 190, ATTACK.saber); kick(w.d.dmg > 1 ? 6 : 3, w.d.dmg > 1 ? 0.07 : 0.04);
      }
    }
    if (w.t >= w.d.t + 0.05) { S.swing = null; S.comboT = 0.4; }
  } else if (!S.comboT) S.combo = 0;
  if (S.lmb > 0 && !S.stun) S.weapon === 1 ? fire() : slash();
}
