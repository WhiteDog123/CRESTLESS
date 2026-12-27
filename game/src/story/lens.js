/* 낮은 곳에서 올려다본 기사의 그림. 그림자는 없음 */
import { Raster, STEELC, tone } from '../art/raster.js';
import { RGB, rgb } from '../art/sprite.js';

const SC = 3.7, FAR = 900, KY = -0.2, KZ = 0.98, TRAIL = ['#5f9cf0', '#5f9cf0', '#86b8fa', '#b4d4ff'].map(rgb), RIM = (255 << 24 | STEELC[2] << 16 | STEELC[1] << 8 | STEELC[0]) >>> 0;
/* 멀수록 작아지는 눈 */
const BELOW = { size: SC, ky: KY, kz: KZ, gap: 3.4 * SC, far: () => -1e9, at: (q, px, py) => { const Y = q[1] - py, d = Y * KZ + q[2] * KY, k = FAR / (FAR - d); return [px + (q[0] - px) * k, py * KY + (Y * KY - q[2] * KZ) * k, d]; } };
export function Lens(w, h) {
  const R = Raster(w, h, BELOW);
  return {
    clear: R.clear, add: (model, x, y, yaw = 0) => R.add(model, x, y, yaw),
    /* area: 그림이 있는 네모, mat(자리): 그 점의 재료. l 은 칼날의 테두리, 비었으면 '' */
    finish() {
      const [img] = R.finish(f => (f.m === 'Q' ? TRAIL : RGB[f.m])[tone(f)], { flat: true }), px = new Uint32Array(img.data.buffer).slice(), { face, faces } = R;
      return { img, area: R.drawn, mat: i => px[i] === RIM ? 'l' : face[i] ? faces[face[i]].m : '' };
    },
  };
}
/* 칼날: 본게임의 파랑과 흰색으로, 켜지는 만큼(on)만 길게 */
export const blade = (parts, P, on) => parts.filter(p => p.m !== 'P' && p.m !== 'Q' || on > 0.02).map(p => { if (p.m !== 'P' && p.m !== 'Q') return p; const L = (22 + 16 * P.blade) * on; return p.m === 'P' ? { ...p, m: 'L', y: 4 + L / 2, d: L } : { ...p, y: 4 + L / 2, h: L }; });
