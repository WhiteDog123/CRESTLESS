/* 외바퀴 돌격기: 주위를 돌다가 겨누고 돌진 */
import { ORANGE } from '../art/fire.js';
import { skinOf } from '../art/foe.js';
import { rollerPose } from '../art/roller.js';
import { rollerSettle } from '../art/settle.js';
import { DATA, K, g } from '../core/config.js';
import { FOES } from '../core/registry.js';
import { STAGES } from '../core/stages.js';
import { KIND, S } from '../core/state.js';
import { clamp, diff } from '../core/space.js';
import { spark } from '../fx/fx.js';
import { bounced } from '../fx/impact.js';
import { heatOfLane } from '../fx/lane.js';
import { takeHit } from '../play/combat.js';
import { basicFoe } from './common.js';

const LOCK = 0.2, { near, fan } = DATA.look.lane; /* LOCK: 돌진하기 이만큼 전부터 겨눈 방향이 굳음 */
function think(e, dt, o) {
  const { F, d, dx, dy, to, open, hurry } = o; let way = o.way;
  if (e.state === 'move') {
    e.cd -= dt;
    const turn = 1 - Math.exp(-14 * dt);
    if (!e.go) { /* 차례가 아니면 돌진 거리 바깥을 돎 */
      const near = clamp((d - F.range) / 60, 0, 1), side = Math.sqrt(1 - near * near * 0.8) * e.side; /* 다가온 주인공에게서 달아나지는 않음 */
      if (d > 120) { o.mx = (dx * near - dy * side) / d * F.speed; o.my = (dy * near + dx * side) / d * F.speed; }
      if (d < F.range + 80) way = null;
    } else if (d > 120) { o.mx = dx / d * F.speed; o.my = dy / d * F.speed; }
    if (way) { o.mx = way[0] * F.speed; o.my = way[1] * F.speed; }
    o.mx *= hurry; o.my *= hurry;
    e.face += diff(e.go || !(o.mx || o.my) ? to : Math.atan2(o.my, o.mx), e.face) * turn;
    if (e.go && d < F.range && e.cd <= 0 && open) { e.state = 'wind'; e.t = F.windup; }
  } else if (e.state === 'wind') {
    if (e.t > LOCK) e.face += diff(to, e.face) * (1 - Math.exp(-22 * dt));
    spark(e, 1, e.t <= LOCK && 'lane'); /* 멈춰 기다리는 동안은 불꽃도 멈춤 */
    if ((e.t -= dt) <= 0) { e.state = 'rush'; e.t = F.rushTime; e.hit = false; }
  } else if (e.state === 'rush') {
    const c = Math.cos(e.face), s = Math.sin(e.face);
    o.mx = c * F.rushSpeed; o.my = s * F.rushSpeed; e.t -= dt;
    S.marks.push({ x: e.x, y: e.y, a: e.face, t: 2.5 }); spark(e, 1);
    if (!e.hit && d < 36) {
      const off = () => { e.stun = F.stun; e.state = 'move'; e.cd = 0.5; e.kx = -dx / d * 380; e.ky = -dy / d * 380; bounced(e); };
      const r = takeHit(Math.atan2(-dy, -dx), F.damage, 45, off);
      if (r !== 'miss') e.hit = true;
      if (r === 'parry') { off(); o.mx = o.my = 0; }
      else if (r === 'hit') { e.t = 0; }
    }
    if (e.t <= 0 && e.state === 'rush') { e.state = 'rest'; e.t = F.recover; }
  } else if ((e.t -= dt) <= 0) { e.state = 'move'; e.cd = F.cooldown; }
}
/* 옛 돌진 예고 */
function lane(e) {
  if (STAGES.lane || e.state !== 'wind' || e.stun > 0) return;
  const F = KIND[e.kind];
  const c = Math.cos(e.face), s = Math.sin(e.face), L = F.rushSpeed * F.rushTime, p = 1 - e.t / F.windup;
  for (const [len, col] of [[L, 'rgba(240,149,149,.22)'], [L * p, 'rgba(240,149,149,.4)']]) {
    g.fillStyle = col; g.beginPath();
    g.moveTo(e.x - s * 18, (e.y + c * 18) * K); g.lineTo(e.x - s * 18 + c * len, (e.y + c * 18 + s * len) * K);
    g.lineTo(e.x + s * 18 + c * len, (e.y - c * 18 + s * len) * K); g.lineTo(e.x + s * 18, (e.y - c * 18) * K); g.fill();
  }
}
FOES.charge = basicFoe({
  shine: (e, add) => add(e.x + Math.cos(e.face) * 14, e.y + Math.sin(e.face) * 14, e.state === 'rush' ? 120 : 62, [255, 140, 70], e.state === 'move' ? 0.36 : 0.75, 24, e, 8),
  beam: e => { const F = KIND[e.kind]; return { on: e.state === 'wind', t: e.t, wait: F.windup, lock: LOCK, length: F.rushSpeed * F.rushTime, half: 18, near, fan, eye: true, dig: true }; }, heat: e => STAGES.lane ? heatOfLane(e) : undefined,
  pose: rollerPose, think, lane, cutAt: 26, top: '#F0997B', arc: '#ffb27a',
  hot: ['#ffffff', '#ffe2c4', '#ff9a5c', '#d85a30'], plate: ['#d85a30', '#f29a72', '#3b3e4b'],
  skin: skinOf('O', ['#7d3016', '#cc5a26', '#ff8748', '#ffc79c'], ['#c0481a', '#f8742c', '#ff9444', '#ffc491'], '#ffe3c4', '#fff4e4', '#ff8a38'), foot: [17, 8], settle: rollerSettle, crater: 29,
  wounds: { plate: 'O', hole: { r: 7, gap: 12, most: 4, from: [10, 2, -6, -12], step: 3.4, reach: 18, keep: [0, 22.5, 25, 8] } }, // keep: 겨눌 때 빛나는 눈
  blaze: ORANGE, flash: [255, 128, 58], // 터질 때의 불길과 빛
  bump: e => { if (e.state === 'move' && !e.go && S.t - e.flipA > 0.5) { e.side *= -1; e.flipA = S.t; } },
});
