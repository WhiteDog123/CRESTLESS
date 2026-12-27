import { runAll } from '../../kit/registry.js';
import { Boss } from '../boss/index.js';
import { DATA, K, MH, MW, VH, W, Z } from '../core/config.js';
import { P } from '../core/tune.js';
import { FOES, STEPS } from '../core/registry.js';
import { fitView } from '../core/stages.js';
import { KIND, ROCKS, Ruin, S, focus, gap } from '../core/state.js';
import { aim, clamp, move, pace } from '../core/space.js';
import { SOOT, burst, fume, kick, often, ring, wearStep } from '../fx/fx.js';
import { LEFT, wreckStep } from '../fx/wreck.js';
import { effectsStep } from '../fx/effects.js';
import { woundClock } from '../fx/hit.js';
import { lateClock } from '../fx/late.js';
import { glareClock } from '../fx/glare.js';
import { clashClock } from '../fx/parry.js';
import { flow } from '../fx/ground.js';
import { treadStep } from '../fx/tread.js';
import { over } from '../view/depth.js';
import { skyStep } from '../view/sky.js';
import { ATTACK, hitFoe, lateStep, takeHit } from './combat.js';
import { chase, handOver } from './chase.js';
import { playerStep } from './player.js';
import { direct } from '../foes/common.js';
import { waveStep } from './waves.js';

function bitsStep(dt) {
  for (const p of S.bits) { p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (!p.up) p.vz -= 600 * dt; if (p.z < 0) { p.z = 0; p.vz *= -0.4; p.vx *= 0.6; p.vy *= 0.6; } }
  for (const k of ['beams', 'ghosts', 'rings', 'bits', 'marks']) S[k] = S[k].filter(o => (o.t -= dt) > 0);
}
export function step(dt) {
  fitView();
  pace.f = dt * 60; lateStep(dt); clashClock(dt); glareClock(dt); woundClock(dt); lateClock(dt);
  if (S.stop > 0) { S.stop -= dt; return; }
  S.t += dt;
  const dec = k => { S[k] = Math.max(0, S[k] - dt); };
  ['fireCd', 'dashCd', 'parryT', 'comboT', 'stamWait', 'stamFlash', 'lmb', 'inv', 'hurt', 'stun', 'magFlash', 'readyT', 'slide'].forEach(dec);
  S.shake = Math.max(0, S.shake - dt * 30);

  if (S.dead) { /* 적과 총알은 그대로 멈추고 기사만 무너짐. 다시 시작은 클릭으로 */
    const u = q => 1 - Math.pow(1 - clamp(q / 0.14, 0, 1), 3), d = u(S.deadT + dt) - u(S.deadT);
    move(S, S.vx * d, S.vy * d, 16); S.deadT += dt;
    if (S.deadT > 0.35) often(29, dt, () => fume(S, 30, 12, 0.95, SOOT));
    bitsStep(dt); flow(dt); effectsStep(dt); camera(dt); return;
  }
  S.lift = Math.max(0, S.lift - dt);
  if (focus()) { S.boost = S.guard = S.moving = false; S.dash = S.slide = S.lmb = S.vx = S.vy = 0; S.swing = null; }
  else if (S.scene) Boss.sceneStep(dt); else playerStep(dt, dec);
  camera(dt);

  runAll(STEPS, dt);
}
/* 한 프레임의 규칙. 위에서부터 차례로 돌고, 프로토타입에서 이름으로 끄거나 바꿀 수 있음 */
Object.assign(STEPS, {
  waves: dt => { if (!S.dead && !S.hold) waveStep(dt); },
  wear: dt => wearStep(dt),
  turns: dt => direct(dt),
  foes: dt => { for (const e of S.foes) FOES[e.kind].step(e, dt); },
  shots: dt => shotsStep(dt),
  boss: dt => { Boss.spearStep(dt); S.white = Math.max(0, S.white - dt); if (S.rubble && (S.rubble.t -= dt) <= 0) S.rubble = null; },
  clear: () => { S.foes = S.foes.filter(e => FOES[e.kind].stays(e)); S.shots = S.shots.filter(b => !b.gone); },
  bits: dt => bitsStep(dt),
  wrecks: dt => { for (const w of S.wrecks) wreckStep(w, dt); S.wrecks = S.wrecks.filter(w => w.age < LEFT); },
  ground: dt => treadStep(dt),
  effects: dt => effectsStep(dt),
  sky: dt => skyStep(dt),
});
function shotsStep(dt) {
  for (const b of S.shots) {
    b.x += b.vx * dt; b.y += b.vy * dt; if (b.h) b.h += (Z - b.h) * (1 - Math.exp(-7 * dt));
    if (b.mine) {
      for (const e of S.foes) if (!b.gone && !(e.drop > 0) && Math.hypot(b.x - e.x, b.y - e.y) < KIND[e.kind].r + 12) {
        b.gone = true; hitFoe(e, DATA.player.reflectDamage, Math.atan2(b.vy, b.vx), 320, ATTACK.reflect); ring(e.x, e.y, 50, '#5DCAA5', 5, null, ['parry', '#8fc8ff']); kick(5, 0.05);
      }
    } else if (Math.hypot(b.x - S.x, b.y - S.y) < 24) {
      const back = () => {
        const a = aim(), q = Math.atan2(a.y - S.y, a.x - S.x);
        b.x = S.x + Math.cos(q) * 30; b.y = S.y + Math.sin(q) * 30;
        b.vx = Math.cos(q) * DATA.player.reflectSpeed; b.vy = Math.sin(q) * DATA.player.reflectSpeed; b.mine = true;
        if (b.gone) { b.gone = false; S.shots = S.shots.filter(o => o !== b).concat(b); }
      }, r = takeHit(Math.atan2(b.y - S.y, b.x - S.x), b.dmg, 22, back);
      if (r === 'parry') back(); else if (r === 'hit') b.gone = true;
    }
    if (!b.gone && (b.x < 26 || b.x > MW - 26 || b.y < 94 || b.y > MH - 34 || ROCKS.some(o => gap(o, b.x, b.y) < 0))) {
      b.gone = true; burst(b.x, b.y, Z, 6, b.mine ? '#9FE1CB' : FOES[b.from].shot[2], 160, b.mine && ['parry', '#d8f0ff', '#d8f0ff']);
    }
  }
}
export function lens(dt) {
  const amt = (S.weapon === 1 && S.rmb ? P.leanAim : P.lean) / 100, f = 1 - Math.exp(-P.camK * dt), g2 = 1 - Math.exp(-P.camK * 0.6 * dt);
  const go = S.boost ? W * P.lead / 100 + Math.hypot(S.vx, S.vy) / P.camK : 0;
  const held = focus(); if (held || S.scene) handOver();
  if (held) { const v = Boss.shotOf(held).go; S.fx = S.x + (held.x - S.x) * v; S.fy = S.y + (held.y + 20 - S.y) * v; S.ox *= 1 - g2; S.oy *= 1 - g2; S.cx = clamp(S.fx + S.ox - W / 2, 0, MW - W); S.cy = clamp(S.fy * K - Z + S.oy - VH / 2, 0, MH * K - VH); return; }
  if (S.scene) { const v = Boss.view(), q = S.scene; S.fx = S.x + (q.wx + Math.cos(q.face) * 230 - S.x) * v; S.fy = S.y + (q.wy + Math.sin(q.face) * 230 - S.y) * v; S.ox *= 1 - g2; S.oy *= 1 - g2; S.cx = clamp(S.fx + S.ox - W / 2, 0, MW - W); S.cy = clamp(S.fy * K - Z + S.oy - VH / 2, 0, MH * K - VH); return; }
  const wide = (S.mx / W * 2 - 1) * amt * W, high = clamp(S.my / VH * 2 - 1, -1, 1) * amt * VH;
  if (!chase(dt, wide, high, g2)) {
    S.fx += (S.x - S.fx) * f; S.fy += (S.y - S.fy) * f;
    S.ox += (wide + S.dx * go - S.ox) * g2;
    S.oy += (high + S.dy * go * K - S.oy) * g2;
  }
  S.cx = clamp(S.fx + S.ox - W / 2, 0, MW - W); S.cy = clamp(S.fy * K - Z + S.oy - VH / 2, 0, MH * K - VH);
}
export function camera(dt) {
  if (!S.dead) { lens(dt); S.cy = over(S.cy); } /* 위쪽 끝에서는 담 너머까지 */
  for (const b of Ruin.props) if (b.tall) {
    const hide = [S, ...S.foes].some(o => { if (o.drop > 0 || o.x < b.x || o.x > b.x + b.w || !b.own.some(q => Math.abs(o.x - q.x) < q.hw * Math.abs(q.c) + q.hd * Math.abs(q.s) + q.rr + 10)) return false; const q = (b.key(o.x) - o.y) * K; return q > 0 && q < b.tall; });
    b.a += ((hide ? 0.4 : 1) - b.a) * Math.min(1, dt * 12);
  }
}
