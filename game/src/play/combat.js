import { Hero } from '../art/knight.js';
import { USE_STAMINA, Z } from '../core/config.js';
import { GUARD_ARC, PARRY_LATE } from '../core/moves.js';
import { FOES } from '../core/registry.js';
import { S } from '../core/state.js';
import { diff } from '../core/space.js';
import { burst, kick, ring } from '../fx/fx.js';
import { unwound, wound } from '../fx/hit.js';
import { rewind } from '../fx/late.js';
import { clash } from '../fx/parry.js';

/* 기사의 회복. 부서진 곳이 빛의 선을 따라 고쳐지는 효과와 소리가 함께 나옴 */
export function heal(n) { const was = S.hp; S.hp = Math.min(100, was + n); if (S.hp > was) { S.healA = S.t; S.healFrom = Hero.wearOf(was); } }

/* 공격 속성: 공격은 속성만 알고, 적이 속성에 따라 반응을 정함.
   새 공격은 ATTACK에 한 줄 추가. 적마다 다른 죽음은 foes.js의 death에 적음 */
export const ATTACK = { saber: 'cut', rifle: 'bullet', reflect: 'bullet', aimed: 'impact', ram: 'impact' };
export const hitFoe = (e, dmg, ang, push, type) => FOES[e.kind].hit(e, dmg, ang, push, type);
function parried(ang) {
  const c = Math.cos(ang), s = Math.sin(ang);
  S.stam = Math.min(100, S.stam + 30); S.lastGuard = -9; S.parryA = S.t; S.parryT = Math.max(S.parryT, 0.08);
  ring(S.x + c * 30, S.y + s * 30, 70, '#FAC775', 7, 'parry'); burst(S.x + c * 30, S.y + s * 30, Z, 14, '#FAEEDA', 300, null, 'parry');
  kick(6, 0.1); clash(S.x + c * 30, S.y + s * 30, ang);
}
function fallDown(c, s) {
  S.hp = 0; S.dead = 1; S.deadT = 0; S.swing = null; S.guard = false; S.dash = 0; S.reload = 0; S.healA = -9; S.vx = -c * 9; S.vy = -s * 9;
  burst(S.x, S.y, Z, 24, '#fff0dc', 200); kick(14, 0);
}
/* 맞은 직후 PARRY_LATE 안에 누르면 피해를 되돌리고 패링. 쓰러질 피해도 그동안은 쓰러지지 않고 기다림 */
export function lateStep(dt) {
  const o = S.late; if (!o || (o.t -= dt) > 0) return;
  S.late = null; if (o.kill && !S.dead) fallDown(Math.cos(o.ang), Math.sin(o.ang));
}
export function lateParry() {
  const o = S.late; if (!o || S.dead || S.stun > 0 || S.dash > 0 || Math.abs(diff(o.ang, S.face)) >= GUARD_ARC) return;
  S.late = null; S.hp = Math.min(100, S.hp + o.lost); S.vx = S.vy = 0; S.inv = S.hurt = 0; S.shoveA = -9; S.boost = false;
  const [w, gone] = unwound(); parried(o.ang); rewind(w, gone); o.then();
}
/* then: 뒤늦게 패링했을 때 공격한 쪽에 일어날 일. 없으면 뒤늦은 패링을 받지 않음 */
export function takeHit(ang, dmg, cost, then) {
  if (S.dash > 0 || S.inv > 0 || S.dead) return 'miss';
  const front = Math.abs(diff(ang, S.face)) < GUARD_ARC, c = Math.cos(ang), s = Math.sin(ang);
  const parry = front && S.parryT > 0 && S.weapon === 2 && !S.swing && !S.stun; /* 버튼을 떼도 판정 시간은 유지 */
  if (!parry) S.boost = false;
  if (parry) {
    parried(ang); return 'parry';
  }
  const had = S.hp, block = front && S.guard;
  if (block) {
    S.hp -= dmg * 0.85; if (USE_STAMINA) { S.stam -= cost; S.stamWait = 0.8; } S.vx = -c * 560; S.vy = -s * 560; S.inv = 0.15; S.hurt = 0.15; S.shoveA = S.t;
    burst(S.x + c * 28, S.y + s * 28, Z, 5, '#ED93B1', 200, null, 'hit'); kick(4, 0.03);
    if (S.stam <= 0) { S.stam = 0; S.stun = 0.8; S.guard = false; burst(S.x, S.y, Z, 16, '#ED93B1', 260, null, 'hit'); kick(9, 0.08); }
  } else {
    S.hp -= dmg; S.vx = -c * 420; S.vy = -s * 420; S.inv = 0.45; S.hurt = 0.35; S.swing = null;
    burst(S.x, S.y, Z, 10, '#F09595', 200, null, 'hit'); kick(9, 0.06);
  }
  const kill = S.hp <= 0; S.hp = Math.max(0, S.hp); wound(ang, had - S.hp, block);
  if (then && S.weapon === 2) S.late = { t: PARRY_LATE, ang, lost: had - S.hp, kill, then };
  else if (kill) fallDown(c, s);
  return 'hit';
}
