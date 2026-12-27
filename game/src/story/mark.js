/* 로고: 펜촉으로 쓴 CRESTLESS. C는 빈 방패이고, 얕은 사선이 글자를 가름 */
import { pane } from '../art/shapes.js';

const hull = p => { p = [...p].sort((a, b) => a[0] - b[0] || a[1] - b[1]); const h = q => { const o = []; for (const v of q) { while (o.length > 1 && (o.at(-1)[0] - o.at(-2)[0]) * (v[1] - o.at(-2)[1]) - (o.at(-1)[1] - o.at(-2)[1]) * (v[0] - o.at(-2)[0]) <= 0) o.pop(); o.push(v); } o.pop(); return o; }; return [...h(p), ...h([...p].reverse())]; };
const poly = (c, p) => { c.beginPath(); p.forEach(v => c.lineTo(v[0], v[1])); c.closePath(); c.fill(); };
const pen = (c, line, nib) => { for (let i = 1; i < line.length; i++) poly(c, hull([line[i - 1], line[i]].flatMap(p => nib.map(n => [p[0] + n[0], p[1] + n[1]])))); };
const flat = (w, h) => [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
const crisp = (c, w, h) => { const d = c.getImageData(0, 0, w, h); for (let i = 3; i < d.data.length; i += 4) d.data[i] = d.data[i] > 118 ? 255 : 0; c.putImageData(d, 0, 0); };
const LW = 350, LH = 112, CREAM = '#f4ecd8', SCAR = '#ff9cc8';
const blank = () => { const c = pane(LW, LH), x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = CREAM; return [c, x]; };
/* 우주선 뼈대: 넓고 끊긴 획 */
const SHIP = { C: [[[6, 0], [1.4, 0], [0, 1.8], [0, 8.2], [1.4, 10], [6, 10]]], R: [[[0, 0], [4.8, 0], [6, 1.4], [6, 3.8], [4.8, 5.2], [1.8, 5.2], [6.2, 10]], [[0, 3], [0, 10]]], E: [[[0, 0], [6, 0]], [[0, 5], [5, 5]], [[0, 10], [6, 10]]], S: [[[6, 0], [1.2, 0], [0, 1.4], [0, 3.6], [1.2, 5], [4.8, 5], [6, 6.4], [6, 8.6], [4.8, 10], [0, 10]]], T: [[[-0.3, 0], [6.3, 0]], [[3, 0], [3, 10]]], L: [[[0, 0], [0, 8.4], [1.4, 10], [6, 10]]] };
const NIB = k => [[-3.3, 1.9], [1.9, -2.7], [3.3, -1.9], [-1.9, 2.7]].map(n => n.map(v => v * k));
/* 한 번에 벤 자국. from과 to 사이만 어긋나고, 빛은 양 끝에만 남음 */
function slash(a, y0, y1, gap, dx, tail) {
  const [c, y] = blank(), f = v => y0 + (y1 - y0) * v / LW;
  for (const s of [0, 1]) { const e = s ? gap / 2 : -gap / 2, Z = s ? LH : 0; y.save(); y.beginPath(); y.moveTo(0, Z); y.lineTo(LW, Z); y.lineTo(LW, f(LW) + e); y.lineTo(0, f(0) + e); y.closePath(); y.clip(); y.drawImage(a, s ? dx : -dx, 0); y.restore(); } crisp(y, LW, LH);
  y.fillStyle = SCAR; for (let v = 0; v < LW; v++) { const n = Math.min(v, LW - 1 - v); if (n < tail) y.fillRect(v, Math.round(f(v)) - (n > tail * 0.45 ? 1 : 0), 1, n > tail * 0.45 ? 2 : 1); } return [c, y];
}
/* 폭 6.6, 높이 11 */
const W1 = (w, l) => Object.assign(l, { w }), SH = () => [[6.8, 2.8], [6.8, 0], [0, 0], [0, 6], [1, 8.4], [3.4, 11], [5.8, 8.6], [6.6, 7]];
const CREST = [SH(), W1(0.36, [[5, 2.3], [2.2, 2.3], [2.2, 5.9], [2.7, 7.2], [3.6, 8.1]])]; /* 굵은 테두리 안을 가는 선이 따라감 */
/* gap 0은 베이기 전, 3은 벤 뒤 */
function wordmark(gap = 3) {
  const [a, x] = blank(); for (const l of CREST) pen(x, l.map(p => [18 + p[0] * 4.7, 15 + p[1] * 4.7]), NIB(1.02 * (l.w || 1)));
  let X = 65; for (const ch of 'RESTLESS') { for (const l of SHIP[ch]) pen(x, l.map(p => [X + p[0] * 4, 20 + p[1] * 4.1]), NIB(0.86)); X += 24 + 11.2; } crisp(x, LW, LH);
  return gap ? slash(a, 55, 29, gap, gap * 2 / 3, 11)[0] : a;
}
const paint = (x, img, X, Y) => { const s = pane(LW, LH), c = s.getContext('2d'); c.drawImage(img, 0, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = '#0b1026'; c.fillRect(0, 0, LW, LH); for (const [a, b] of [[1, 1], [0, 1], [1, 0]]) x.drawImage(s, X + a, Y + b); x.drawImage(img, X, Y); };
export const LOGO = { x: 278, y: 8, w: LW, h: LH, edge: 60, from: 55, to: 29 }; /* edge: C가 끝나는 곳, from to: 베인 선의 양 끝 높이 */
/* gap: 벌어진 정도 */
export const logoPic = gap => { const c = pane(LW, LH); paint(c.getContext('2d'), wordmark(gap), 0, 0); return c; };
export const mark = logoPic(3);
