/* 도트로 찍는 선, 고리, 원. 배율이 정수가 아니거나 화면이 흔들리는 중에도 도트 사이가 벌어지지 않게 장치의 점에 맞춤
     const { fit, px, dash } = Dots(g); fit(); px(10, 20, 2, 2, '#fff');
   카메라를 옮긴 뒤에는 fit 을 한 번 부름. squash 는 땅에 눕힌 고리의 납작한 정도 */
import { noise } from './math.js';
const { sin, cos, max, min, floor, round, abs, sqrt, PI } = Math;

export const pane = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });

export function Dots(g, squash = 0.6) {
  let k = 1, ox = 0, oy = 0;
  /* 카메라를 옮긴 뒤 한 번 부름 */
  function fit() { const m = g.getTransform(); k = m.a; ox = m.e; oy = m.f; }
  const X = x => (round(x * k + ox) - ox) / k, Y = y => (round(y * k + oy) - oy) / k;
  const rect = (x, y, w, h) => { const a = X(x), b = Y(y); g.fillRect(a, b, X(x + w) - a, Y(y + h) - b); };
  /* rect 와 같은 네모를 길(path)에 더함 */
  const into = (x, y, w, h) => { const a = X(x), b = Y(y); g.rect(a, b, X(x + w) - a, Y(y + h) - b); };
  const pic = (im, x, y) => g.drawImage(im, X(round(x)), Y(round(y)));
  const px = (x, y, w, h, c) => { g.fillStyle = c; rect(round(x), round(y), w, h); };

  /* cols: 시작부터 끝까지의 색 */
  function streak(x0, y0, x1, y1, w0, w1, cols) {
    const n = max(1, round(max(abs(x1 - x0), abs(y1 - y0)))), m = cols.length;
    for (let i = 0; i <= n; i++) { const u = i / n, w = max(1, round(w0 + (w1 - w0) * u)); px(x0 + (x1 - x0) * u - w / 2, y0 + (y1 - y0) * u - w / 2, w, w, cols[min(m - 1, floor(u * m))]); }
  }
  /* 양 끝이 뾰족한 획 */
  const dash = (x, y, a, l, w, col) => { const n = max(1, round(l)), c = cos(a), s = sin(a); for (let i = 0; i < n; i++) { const q = max(1, round(w * (1 - abs(i / n * 2 - 1) ** 2))); px(x + c * i - q / 2, y + s * i - q / 2, q, q, col); } };
  /* 뿌리는 굵고 끝은 뾰족한 가시 */
  const spike = (x, y, a, l, w, col) => { const n = max(1, round(l)), c = cos(a), s = sin(a); for (let i = 0; i < n; i++) { const q = max(1, round(w * (1 - i / n))); px(x + c * i - q / 2, y + s * i - q / 2, q, q, col); } };
  /* 속이 찬 볼록한 모양 */
  function poly(p, col) {
    let y0 = 1e9, y1 = -1e9; for (const q of p) { y0 = min(y0, q[1]); y1 = max(y1, q[1]); }
    for (let y = round(y0); y < y1; y++) { let a = 1e9, b = -1e9; for (let i = 0; i < p.length; i++) { const s = p[i], e = p[(i + 1) % p.length], yy = y + 0.5; if ((s[1] > yy) === (e[1] > yy)) continue; const x = s[0] + (e[0] - s[0]) * (yy - s[1]) / (e[1] - s[1]); a = min(a, x); b = max(b, x); } if (b > a) px(a, y, max(1, round(b) - round(a)), 1, col); }
  }
  /* 땅에 눕힌 고리. gap 만큼 끊어짐 */
  function hoop(x, y, r, thick, col, gap, seed) {
    const n = round(r * 5); let a0 = -9, b0 = -9;
    for (let i = 0; i < n; i++) {
      const a = i / n * 2 * PI; if (gap && noise(a * 3.2, seed) < gap) continue;
      const px0 = round(x + cos(a) * r), py0 = round(y + sin(a) * r * squash); if (px0 === a0 && py0 === b0) continue; a0 = px0; b0 = py0;
      const w = max(1, round(thick * (0.6 + 0.4 * abs(cos(a))))), h = max(1, round(thick * (0.35 + 0.4 * abs(sin(a))))); px(px0 - w / 2, py0 - h / 2, w, h, col);
    }
  }
  function disc(x, y, r, col) { for (let q = -floor(r); q <= r; q++) { const w = floor(sqrt(max(0, r * r - q * q))); if (w) px(x - w, y + q, w * 2, 1, col); } }
  return { fit, rect, into, pic, px, streak, dash, spike, poly, hoop, disc };
}
