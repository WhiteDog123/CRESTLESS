/* 살아 있는 풀밭의 풀 모양(비주얼 단계 depth). 14가지를 눕는 정도별로 미리 그림
   0~2 밟힌 풀, 3~5 보통, 6~8 키 큰 풀, 9 이삭, 10 넓은 잎, 11 토끼풀, 12~13 들꽃 */
import { hash, pane } from './shapes.js';
const { abs, cos, floor, round, sin, sqrt } = Math;

export const TW = 40, TH = 30, FR = 9, KINDS = 14, HIGH = [7, 8, 8, 13, 14, 15, 22, 24, 26, 28, 18, 8, 20, 20]; /* HIGH: 모양마다 가장 높은 점 */
/* 모든 풀의 점(RGBA). 처음 쓸 때 그림 */
let done = null;
export function leaves() {
  if (done) return done; const sheet = pane(TW * FR, TH * KINDS);
  const T = { dry: ['#5d5a35', '#7c774a', '#9b945f', '#bcb37a'], mid: ['#37452a', '#556638', '#7d8d48', '#a9b562'], deep: ['#26331f', '#40532c', '#6b8040', '#a7ba5e'], lime: ['#2c3a22', '#4c6030', '#7f9446', '#bccb6c'], reed: ['#38442a', '#6a7442', '#a39d62', '#d8cc93'] }, x = sheet.getContext('2d');
  const strand = (ox, oy, x0, len, lean, bend, C, wide = 1, top = 0) => { let X = 0, Y = 0; for (let z = 0; z <= len; z++) { const u = z / len; X = ox + round(x0 + (lean + bend * len / 13) * u * u); Y = oy - round(z * (1 - abs(bend) * 0.035 * u)); x.fillStyle = C[u > 0.82 ? 3 : u > 0.5 ? 2 : u > 0.22 ? 1 : 0]; x.fillRect(X, Y, wide > 1 && u > 0.15 && u < 0.8 ? wide : 1, 1); } if (top) { x.fillStyle = C[3]; x.fillRect(X, Y - 3, 2, 4); x.fillStyle = C[2]; x.fillRect(X + 1, Y - 1, 1, 3); } return [X, Y]; };
  for (let k = 0; k < KINDS; k++) for (let q = 0; q < FR; q++) {
    const ox = q * TW + 20, oy = (k + 1) * TH - 1, bend = (q - 4) * 2, r = i => hash(k * 17 + i, 77), many = (n, wide, lo, hi, C, lean, top) => { for (let i = 0; i < n; i++) strand(ox, oy - (i % 3 === 2 ? 1 : 0), (i / (n - 1) - 0.5) * wide, lo + r(i) * (hi - lo), ((i / (n - 1) - 0.5) + (r(i + 9) - 0.5) * 0.5) * lean, bend * (0.8 + r(i + 5) * 0.4), C, 1, top && r(i + 3) > 0.35); };
    if (k < 3) many(3 + k, 5 + k, 2, 5 + k * 0.5, k === 1 ? T.mid : T.dry, 5);
    else if (k < 6) many(k + 2, 7, 6, 7 + k, k === 4 ? T.lime : T.mid, 9);
    else if (k < 9) many(k + 2, k * 2 - 1, 10, 5 + k * 2, k === 7 ? T.lime : T.deep, 13);
    else if (k === 9) many(5, 8, 15, 22, T.reed, 9, true);
    else if (k === 10) for (let i = 0; i < 7; i++) strand(ox, oy, (i - 3) * 1.4, 7 + (3 - abs(i - 3)) * 2.4, (i - 3) * 4.2, bend * 0.7, i % 2 ? T.deep : T.lime, 2);
    else if (k === 11) for (let i = 0; i < 8; i++) { const a = i * 2.4, X = ox - 1 + round(cos(a) * sqrt(i) * 2.3 + bend * 0.15), Y = oy - 2 + round(sin(a) * sqrt(i) * 1.1); x.fillStyle = T.deep[1]; x.fillRect(X, Y, 2, 2); x.fillStyle = T.mid[i % 4 ? 2 : 3]; x.fillRect(X, Y - 1, 2, 1); }
    else { many(5, 8, 5, 9, T.mid, 9); const C = k === 12 ? ['#e6dfae', '#bdb27c'] : ['#cf98a4', '#96636f']; for (let i = 0; i < 4; i++) { const [X, Y] = strand(ox, oy, (i - 1.5) * 3, 8 + r(i) * 6, (i - 1.5) * 2.4, bend, T.mid); x.fillStyle = C[1]; x.fillRect(X - 1, Y - 1, 3, 2); x.fillStyle = C[0]; x.fillRect(X - 1, Y - 2, 3, 1); x.fillRect(X, Y - 3, 1, 3); } }
  }
  return done = sheet.getContext('2d').getImageData(0, 0, sheet.width, sheet.height).data;
}
