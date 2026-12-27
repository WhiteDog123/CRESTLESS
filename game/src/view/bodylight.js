/* 캐릭터가 받는 빛. 그림판(art/raster.js 의 shine)에 꽂음. 벽과 풀의 빛은 light.js */
import { RGB, mix } from '../art/sprite.js';
import { glows, shine } from '../art/raster.js';
import { DATA } from '../core/config.js';
import { block, ease } from '../core/space.js';
import { S } from '../core/state.js';
import { FULL, SHADE, sunAt } from '../core/sun.js';
import { DIM, INK, faceColor } from './land.js';
const { hypot, max, min, abs } = Math;
export const near = { lamps: () => [] }; /* 가까운 불빛. light.js 가 꽂음 */
/* 면마다 해, 하늘, 가까운 불빛을 받음 */
const LIFT = 0.1, soak = new WeakMap(), hidden = (q, P) => hypot(q.x - P.x, q.y - P.y) > 30 && !!block(q.x, q.y, P.x, P.y); /* soak: 그늘에 드나들 때 한 번에 바뀌지 않게 */
const DARK = 1 - SHADE.reduce((a, v, i) => a + v / FULL[i], 0) / 3;
shine.long = DATA.look.sky.long;
shine.finish = (R, hurt, who = S) => {
  const to = shine.always ? 1 : sunAt(who.x, who.y), old = soak.get(who), s = old === undefined ? to : old + (to - old) * ease(0.2); soak.set(who, s);
  const by = [], most = who === S ? 0.62 : 0.8, lift = shine.lift ?? LIFT; let side = null, top = 0.28;
  for (const q of near.lamps()) {
    const dx = q.x - who.x, dy = q.y - who.y, d = hypot(dx, dy); if (q.own === who || d >= q.r || hidden(q, who)) continue;
    const far = 1 - d / q.r, v = q.a * far; by.push({ dx, dy, z: q.z || 20, a: q.a * far ** 0.8, c: q.c });
    if (v > top && abs(dx) > 14) { top = v; const c = mix(INK, q.c, min(0.9, v * 1.5)); side = dx < 0 ? [c, null] : [null, c]; }
  }
  const lit = f => {
    const C = faceColor(f, s, lift); if (!by.length || glows(f.m)) return C; let [r, g, b] = C; const M = RGB[f.m][2];
    for (const q of by) {
      const x = q.dx - f.x, y = q.dy - f.y, z = q.z - f.z, n = (f.nx * x + f.ny * y + f.nz * z) / (hypot(x, y, z) || 1); if (n <= 0.08) continue;
      const v = q.a * n, k = min(most, v > 0.55 ? 0.8 : v > 0.3 ? 0.5 : v > 0.12 ? 0.26 : v > 0.05 ? 0.1 : 0), w = 1.25 / 255;
      r += (M[0] * q.c[0] * w - r) * k; g += (M[1] * q.c[1] * w - g) * k; b += (M[2] * q.c[2] * w - b) * k;
    }
    return [r, g, b];
  };
  return R.finish(lit, { side, hurt, ink: INK, dim: DIM.map(v => mix(v, 1, lift)), sh: [20 * SHADE[0], 24 * SHADE[1], 50 * SHADE[2], 255 * DARK * max(0.35, s)] });
};
