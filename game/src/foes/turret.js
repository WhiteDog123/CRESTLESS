/* 세 발 포탑: 거리를 두고 돌다가 멈춰서 한 발 */
import { VIOLET as FIRE } from '../art/fire.js';
import { skinOf } from '../art/foe.js';
import { turretSettle } from '../art/settle.js';
import { turretPose } from '../art/turret.js';
import { K } from '../core/config.js';
import { FOES } from '../core/registry.js';
import { KIND, S } from '../core/state.js';
import { box } from '../view/brush.js';
import { basicFoe } from './common.js';

function think(e, dt, o) {
  const { F, d, dx, dy, to, way, open, hurry } = o;
  e.face = to;
  if (e.state === 'move') {
    const fwd = d > F.far ? 1 : d < F.near ? -1 : 0;
    o.mx = (dx / d * fwd - dy / d * e.side * 0.6) * F.speed; o.my = (dy / d * fwd + dx / d * e.side * 0.6) * F.speed;
    if (way) { o.mx = way[0] * F.speed * 1.1; o.my = way[1] * F.speed * 1.1; }
    o.mx *= hurry; o.my *= hurry;
    if (S.t - e.shotAt < F.recover) o.mx = o.my = 0;
    if ((e.cd -= dt) <= 0 && open && e.go) { e.state = 'wind'; e.t = F.windup; }
  } else if ((e.t -= dt) <= 0) {
    const c = Math.cos(to), s = Math.sin(to);
    S.shots.push({ x: e.x + c * 28, y: e.y + s * 28, vx: c * F.shotSpeed, vy: s * F.shotSpeed, mine: false, from: 'shoot', dmg: F.damage });
    e.kx = -c * 110; e.ky = -s * 110; e.shotAt = S.t;
    e.state = 'move'; e.cd = F.cooldown * (0.85 + Math.random() * 0.3); if (Math.random() < 0.4) e.side *= -1;
  }
}
function glow(e, sy) {
  const c = Math.cos(e.face), s = Math.sin(e.face), wind = e.state === 'wind' && !(e.stun > 0);
  const a = S.t - e.shotAt, x = e.x + c * 48, y = sy - 28 + s * 48 * K, dot = (x, y, r, c) => box(Math.round(x - r / 2), Math.round(y - r / 2), Math.ceil(r), Math.ceil(r), c);
  if (wind) { const p = 1 - e.t / KIND.shoot.windup; for (let i = 0; i < 12; i++) { const v = (p * 2 + i * 0.37) % 1, w = i * 2.4; dot(x + Math.cos(w) * 32 * (1 - v), y + Math.sin(w) * 22 * (1 - v), 1 + v * 2, v > 0.6 ? '#ffffff' : '#c3b4ff'); } dot(x, y, 4 + 9 * p, '#a996ff'); dot(x, y, 2 + 5 * p, '#ffffff'); }
  else if (a < 0.07 && !(e.stun > 0)) { dot(x, y, 22, '#c9bcff'); dot(x, y, 13, '#ffffff'); }
}
const VIOLET = [170, 145, 255];
FOES.shoot = basicFoe({
  lamp: VIOLET, // 탄이 내는 빛
  shine: (e, add) => { const w = e.state === 'wind'; add(e.x + Math.cos(e.face) * 26, e.y + Math.sin(e.face) * 26, w ? 110 : 60, VIOLET, w ? 0.8 : 0.34, 26, e, 8); },
  pose: turretPose, think, glow, cutAt: 34, top: '#AFA9EC', arc: '#c9bcff',
  hot: ['#ffffff', '#e2dbff', '#a996ff', '#7f77dd'], plate: ['#7f77dd', '#b3adf0', '#3b3e4b'],
  skin: skinOf('V', ['#463a86', '#7063c8', '#a59cf8', '#dad5ff'], ['#5f4fc0', '#8d7cf6', '#b3a7ff', '#d9d1ff'], '#e9e3ff', '#fbf9ff', '#9c84ff'), foot: [26, 14], settle: turretSettle, crater: 37,
  blaze: FIRE, flash: VIOLET, // 터질 때의 불길과 빛
  shot: ['#8a78ea', '#a996ff', '#c9bcff'], // 꼬리, 몸, 부딪힐 때
  wounds: { plate: 'V', heart: [0, -3, 13], feet: [90, 210, 330].map(a => [Math.cos(a * Math.PI / 180) * 29, Math.sin(a * Math.PI / 180) * 29]), hole: { r: 7, gap: 12, most: 3, from: [10, 2, -6, -12], step: 3.4, reach: 14, keep: [0, 6, 22, 7] } }, // keep: 겨눌 때 빛나는 눈
  bump: e => { e.side *= -1; },
  hurt: (e, dmg) => { if (e.state === 'wind' && dmg > 1) { e.state = 'move'; e.cd = 0.8; } },
});
