/* 멈출 때 어깨 뒤와 종아리에서 한 번 빠지는 김(life 단계). 언제 멈췄는지는 art/life.js 가 앎. 자리와 크기를 S.t 에서 바로 구하므로 1초에 몇 번 그려도 같음 */
import { life, stops } from '../art/life.js';
import { hash } from '../art/shapes.js';
import { K, g } from '../core/config.js';
import { STAGES } from '../core/stages.js';
import { S } from '../core/state.js';
import { snapTo } from '../view/brush.js';
const { cos, sin, exp, max, min, round, PI } = Math, LONG = 1.2, DRAG = 4.2;
/* [높이, 방향, 몸에서 떨어진 거리, 수, 빠르기]: 어깨 뒤 둘, 종아리 둘 */
const VENTS = [1, -1].flatMap(s => [[38, PI + s * 0.75, 9, 24, 96], [14, s * 2.2, 7, 12, 58]]);
function motes(o) {
  let i = 0; const r = () => hash(i++, o.t * 7 % 97);
  return VENTS.flatMap(([z, a, off, many, v]) => { const n = many * life.steam[o.hard ? 1 : 0], out = []; a += o.face; for (let k = 0; k < n; k++) { const w = a + (r() - 0.5) * 0.36, q = v * (0.55 + 0.6 * r()); out.push({ x: o.x + cos(a) * off, y: o.y + sin(a) * off, z, vx: cos(w) * q, vy: sin(w) * q, vz: 3 + 12 * r(), late: 0.1 + 0.26 * k / n, max: 0.4 + 0.35 * r(), size: 3 + 2.5 * r() }); } return out; });
}
export function listSteam(list) {
  if (!STAGES.life) return;
  for (const o of stops) if (S.t >= o.t && S.t - o.t < LONG) { const all = o.motes || (o.motes = motes(o)); for (const front of [false, true]) list.push([S.y + (front ? 0.5 : -0.5), () => draw(all, S.t - o.t, front)]); }
}
/* 도트로 찍음. front: 기사보다 앞에 있는 것만 */
function draw(all, age, front) {
  for (const p of all) {
    const t = age - p.late, u = t / p.max; if (t < 0 || u >= 1) continue; const go = (1 - exp(-DRAG * t)) / DRAG, y = p.y + p.vy * go; if (y > S.y !== front) continue;
    const r = max(1, round(p.size * (0.6 + 1.2 * u) * (1 - u ** 3 * 0.6))), x = snapTo(p.x + p.vx * go) - (r >> 1), Y = snapTo(y * K - p.z - p.vz * t) - (r >> 1);
    g.fillStyle = `rgba(238,244,252,${0.9 * (1 - u) ** 0.8 * min(1, t / 0.05)})`; g.fillRect(x, Y + 1, r, max(1, r - 2)); if (r > 2) g.fillRect(x + 1, Y, r - 2, r);
  }
}
