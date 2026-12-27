import { pane } from '../art/shapes.js';
import { TAU, Z } from '../core/config.js';
import { P } from '../core/tune.js';
import { rad } from '../art/sprite.js';
import { LitBuffer } from '../art/raster.js';
import { boss as shape } from '../art/boss.js';
import { EDGE, KIND, ROCKS, S, gap } from '../core/state.js';
import { clamp, diff } from '../core/space.js';
import { burst, kick, ring } from '../fx/fx.js';
import { struck } from '../fx/impact.js';
import { flare, oldBy } from '../fx/rifle.js';
import { rammed } from '../fx/ram.js';
import { slammed } from '../fx/strike.js';
import { blast } from '../fx/wreck.js';
import { ATTACK, hitFoe, takeHit } from '../play/combat.js';
const { sin, cos, max } = Math;

export const N = 420, CX = 210, GY = 244, B = KIND.boss, ONE = B.one, TWO = B.two, FIRE = B.shoot, BODY = 32, TIP = 176, SC = 0.93;
export const seg = (q, a, d) => clamp((q - a) / d, 0, 1), pane2 = (w, h) => pane(w, h), HOTS = ['#ffffff', '#ffe2c4', '#ff9a5c', '#d85a30'], DUST = ['#8d8a72', '#a5a083', '#75735c'];
export const tilt = (parts, rx, py) => { if (!rx) return parts; const s = sin(rad(rx)), k = cos(rad(rx)); return parts.map(p => ({ ...p, fin: v => { const [x, y, z] = p.fin(v), u = y - py; return [x, py + u * k - z * s, u * s + z * k]; } })); };
export const model = o => shape(1, { roll: 0, lean: 0, bank: 0, tip: 0, hop: 0, open: 0, shut: 0, on: 1, fire: 0, drill: 0, ...o });
export const go = (e, state, t = 0) => { e.state = state; e.t = t; e.age = 0; e.hit = false; };
/* 몸집이 커서 맵 가장자리에 붙으면 화면에서 잘리므로 조금 안쪽까지만 감 */
export const RIM = { x0: EDGE.x0 + 40, x1: EDGE.x1 - 40, y0: EDGE.y0 + 90, y1: EDGE.y1 - 20 };
export const rim = (e, px, py) => { const x = clamp(e.x, RIM.x0, RIM.x1), y = clamp(e.y, RIM.y0, RIM.y1), out = x !== e.x || y !== e.y; e.x = x; e.y = y; if (out && ROCKS.some(r => gap(r, x, y) < BODY - 4)) { e.x = px; e.y = py; } return out; };
const seated = e => e.state === 'enter' || e.state === 'molt' || e.state === 'die';
export const armored = e => e.state !== 'shoot';
/* 흉폭화 연출: 카메라가 다가오는 동안 정면으로 돌아섬 → 다가오자마자 장갑이 터짐 → 주인공에게 돌아감 */
export const BURST = 0.75, BACK = 1.6, DONE = 2.15;
export const puff = (x, y, r, s, t, cols, v) => { const a = Math.random() * TAU, q = Math.random() * r; S.bits.push({ x: x + cos(a) * q, y: y + sin(a) * q, z: 6 + Math.random() * 22, vx: cos(a) * v, vy: sin(a) * v, vz: 20 + Math.random() * 40, up: 1, puff: t, c: cols[Math.random() * cols.length | 0], t, s }); };
export function hit(e, dmg, ang, type, push) {
  if (seated(e)) return;
  if (type === 'bullet' && armored(e)) { /* 총탄을 튕김 */
    const x = e.x - cos(ang) * 40, y = e.y - sin(ang) * 40; ring(x, y, 30, '#e6ebf7', 4, oldBy()); burst(x, y, 40, 9, '#ffd3ae', 300, null, oldBy()); struck(e, false, type, ang); return;
  }
  const was = e.hp; e.hp = max(0, e.hp - dmg); flare(e); burst(e.x, e.y, 40, 6, '#FFFFFF', 200, null, e.hp > 0 && oldBy()); if (e.hp > 0) struck(e, true, type, ang, push);
  const per = B.hp / 10; for (let i = 0; i < 10; i++) if (was > i * per && e.hp <= i * per) e.fell[i] = S.t;
  e.hitAt = S.t;
  if (!e.hp) { go(e, 'die'); e.stun = 0; S.shots = S.shots.filter(o => o.mine); kick(9, 0.12); blast({ x: e.x, y: e.y, kind: 'boss' }, 0.8); }
  else if (e.phase === 1 && e.hp <= B.hp * B.half) { go(e, 'molt'); e.stun = 0; S.shots = S.shots.filter(o => o.mine); kick(6, 0.08); }
}
/* 돌진하는 보스를 래밍으로 받음: 보스는 피해를 받고 계속 달리고, 플레이어는 멈추고 다침 */
export function crash(e) {
  if (e.hit || S.inv > 0) return;
  const a = Math.atan2(e.y - S.y, e.x - S.x); hitFoe(e, P.ram, a, 0, ATTACK.ram); slammed(); rammed(e, true); const old = e.hp > 0 && 'impact'; ring(S.x, S.y, 95, '#FAC775', 9, ['ram', old]); burst(S.x, S.y, Z, 18, '#FAC775', 380, ['ram', '#FFFFFF', '#8fc8ff'], old); kick(12, 0.1);
  S.boost = false; S.pow = 0; e.hit = true; if (!seated(e)) takeHit(a, B.damage, 45);
}
/* 창과 몸통이 닿는 범위. 보이는 창보다 조금 좁음 */
export function touch(e) { const c = cos(e.face), s = sin(e.face), dx = S.x - e.x, dy = S.y - e.y, u = clamp(dx * c + dy * s, 0, 140); return Math.hypot(dx, dy) < 50 || Math.hypot(dx - c * u, dy - s * u) < 28; }
export const shot = (e, side, ahead, a, v) => { const c = cos(e.face), s = sin(e.face); S.shots.push({ x: e.x - s * side + c * ahead, y: e.y + c * side + s * ahead, vx: cos(a) * v, vy: sin(a) * v, mine: false, from: 'boss', dmg: B.shotDamage, h: 62 }); };
export const count = e => e.phase === 1 ? ONE.rushes : TWO.rushes;
export const wait = (e, n) => e.phase === 1 ? n ? ONE.again : ONE.first : TWO.first + (TWO.last - TWO.first) * n / max(1, TWO.rushes - 2);
/* 조준이 굳는 때(돌진까지 남은 시간). 그 뒤로는 방향이 바뀌지 않음 */
export const lockOf = e => e.state === 'still' ? 0.35 : Math.min(0.2, wait(e, e.n) * 0.45);
export function next(e) { /* 다음 돌진, 또는 돌진이 끝난 뒤 */
  e.n++;
  if (e.n < count(e)) return e.phase === 2 && e.n === TWO.rushes - 1 ? go(e, 'back', 0.65) : go(e, 'aim', wait(e, e.n));
  e.n = 0; e.phase === 1 ? go(e, 'rest', B.rest) : go(e, 'heat', TWO.heat);
}
export const again = e => { e.n = 0; go(e, 'aim', wait(e, 0)); };
export function track(e, dt, k) { e.face += diff(Math.atan2(S.y - e.y, S.x - e.x), e.face) * (1 - Math.exp(-k * dt)); }
export const spearBuf = LitBuffer(260, 260);
/* 쓰러진 뒤 빛이 새는 때와 터지는 때(초) */
export const LIGHT = 3, BANG = 4.1;
