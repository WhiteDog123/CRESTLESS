/* 덩어리진 불꽃이 부풀고 검은 연기로 말려 오르는 그림. 미리 구워 두고 차례로 보여 줌 */
import { KY as K, cl, fast, rgb } from './sprite.js';
import { hash, noise, pane } from './shapes.js';
const { sin, cos, max, min, floor, round, sqrt, PI } = Math;

/* 뜨거운 쪽부터 식은 쪽으로 */
export const VIOLET = ['#ffffff', '#f1ecff', '#cfc3ff', '#a996ff', '#7f77dd', '#4d468f'], ORANGE = ['#ffffff', '#ffeedd', '#ffc096', '#ff8f50', '#d85a30', '#84341f'];
const SMOKE = ['#5d5a5e', '#474550', '#34333d', '#25242d'].map(rgb), TIMES = [0, 0.03, 0.06, 0.1, 0.14, 0.19, 0.25, 0.32, 0.4, 0.48, 0.57, 0.66, 0.76, 0.87, 0.98, 1.1];
export const FIRE_END = 1.22;

export function Fire(ramp, size, seed) {
  const w = round(116 * size), h = round(136 * size), foot = 34 * size, cx = w / 2, cy = h - foot, hot = ramp.map(rgb), R = q => hash(q, seed * 13 + 5), n = 26, done = [];
  const lumps = Array.from({ length: n }, (_, i) => { const a = i / n * 2 * PI + R(i) * 0.8, el = -0.1 + R(i + 40) * 1.25; return { x: cos(a) * cos(el), y: sin(a) * cos(el), z: sin(el), far: 0.35 + 0.85 * R(i + 80), r: 7 + 7 * R(i + 120), late: R(i + 160) * 0.05, cool: 0.75 + 0.6 * R(i + 200), up: 0.5 + R(i + 240), ph: R(i + 280) * 6.3 }; });
  lumps.push({ x: 0, y: 0, z: 0.2, far: 0.2, r: 17, late: 0, cool: 1, up: 0.8, ph: 0 });
  function bake(t) {
    const c = pane(w, h), im = new ImageData(w, h), D = im.data, depth = new Float32Array(w * h).fill(-1e9);
    lumps.forEach((o, i) => {
      const a = t - o.late + 0.012; if (a <= 0) return;
      const go = fast(a / 0.3), rise = max(0, a - 0.12), curl = min(1, rise * 1.6);
      const X = cx + (o.x * 27 * o.far * go + sin(o.ph + rise * 3.4) * 7 * curl) * size, Yd = o.y * 27 * o.far * go * size, Z = (15 + o.z * 25 * go + rise * 42 * o.up + cos(o.ph + rise * 3.4) * 4 * curl) * size, Y = cy + Yd * K - Z;
      const r = o.r * size * (0.45 + 0.75 * fast(a / 0.12)) * (1 + 0.35 * cl(rise * 1.5)) * (1 - 0.55 * cl((a - 0.7) / 0.5)), heat = 5.6 * cl(a / 0.42 / o.cool) ** 0.8, melt = cl((a - 0.42) / 0.75);
      for (let y = max(0, floor(Y - r * 1.1)); y <= min(h - 1, Y + r * 1.1); y++) for (let x = max(0, floor(X - r * 1.1)); x <= min(w - 1, X + r * 1.1); x++) {
        const u = (x + 0.5 - X) / r, v = (y + 0.5 - Y) / r, q = (u * u + v * v) * (0.82 + 0.5 * noise(x / 3.5 / size, y / 3.5 / size + i * 3 + seed)); if (q > 1) continue;
        const f = sqrt(max(0, 1 - q)), d = Yd + f * r, k = y * w + x; if (d < depth[k]) continue;
        if (melt && noise(x / 5 / size, (y + t * 30) / 5 / size + i * 7 + seed) < melt * 1.15 - 0.12 * f) continue;
        depth[k] = d; const lit = -u * 0.55 - v * 0.7 + f * 0.35, grain = noise((x + i * 9) / 4 / size, (y + t * 40) / 4 / size + i + seed), tone = heat + (a < 0.05 ? 0 : 1.5 * (0.35 - lit) + 1.5 * (grain - 0.45));
        const col = tone < 5.7 ? hot[min(5, max(0, floor(tone)))] : SMOKE[lit > 0.62 ? 0 : lit > 0.22 ? 1 : lit > -0.25 ? 2 : 3];
        D[k * 4] = col[0]; D[k * 4 + 1] = col[1]; D[k * 4 + 2] = col[2]; D[k * 4 + 3] = 255;
      }
    });
    c.getContext('2d').putImageData(im, 0, 0); return c;
  }
  /* 가운데 아래(foot 만큼 위)가 불의 자리 */
  return { w, h, foot, count: TIMES.length, frame: i => done[i] = done[i] || bake(TIMES[i]), at(t) { let i = 0; while (i < TIMES.length - 1 && t >= TIMES[i + 1]) i++; return this.frame(i); } };
}
