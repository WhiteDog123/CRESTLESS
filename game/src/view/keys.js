/* 키와 마우스 그림. 글자는 키캡에 적힌 것뿐. x, y 는 가운데 */
import { g } from '../core/config.js';
const { round, floor } = Math, INK = '#20283e', PALE = '#f6eedc', DIM = '#b9b6ad', LIT = '#8fe6f2', box = (x, y, w, h, c) => { to.fillStyle = c; to.fillRect(x, y, w, h); };
let to = g;
const FONT = { 1: '00100011000010000100001000010001110', W: '10001100011000110101101011101110001', A: '01110100011000111111100011000110001', S: '01111100001000001110000010000111110', D: '11110100011000110001100011000111110', 2: '01110100010000100110010001000011111' };
function cap(x, y, w, down, name, fill) {
  const H = 13, l = round(x - w / 2), t = round(y - H / 2) + (down ? 2 : 0);
  box(l - 1, t, w + 2, H + (down ? 1 : 3), INK); box(l, t - 1, w, H + (down ? 3 : 5), INK); if (!down) box(l, t + H - 1, w, 3, DIM); box(l, t, w, H, down ? LIT : PALE);
  if (fill !== undefined) { box(l + 4, t + 5, w - 8, 4, INK); if (down) box(l + 5, t + 6, round((w - 10) * fill), 2, fill >= 1 ? '#ffb52e' : PALE); } /* 누르고 있는 만큼 차오름 */
  else if (FONT[name]) [...FONT[name]].forEach((v, i) => { if (+v) box(round(x) - 2 + i % 5, t + 3 + floor(i / 5), 1, 1, INK); });
  else { box(l + 8, t + 8, w - 16, 1, INK); box(l + 8, t + 6, 1, 3, INK); box(l + w - 9, t + 6, 1, 3, INK); }
}
/* on: 'L', 'R' 가운데 눌린 쪽 */
function mouse(x, y, on) {
  const l = round(x) - 9, t = round(y) - 13, R = [5, 3, 2, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 2, 3, 5];
  R.forEach((q, j) => box(l + q - 1, t + j, 21 - 2 * q, 1, INK)); box(l + 5, t - 1, 9, 1, INK); box(l + 5, t + 24, 9, 1, INK);
  R.forEach((q, j) => { box(l + q, t + j, 9 - q, 1, j < 10 && on.includes('L') ? LIT : PALE); box(l + 10, t + j, 9 - q, 1, j < 10 && on.includes('R') ? LIT : PALE); if (j > 10) box(l + 9, t + j, 1, 1, PALE); }); box(l, t + 10, 19, 1, INK); box(l + 8, t + 3, 3, 5, INK); box(l + 9, t + 4, 1, 3, DIM);
}
/* on: 그릴 그림판. 비우면 게임 화면 */
export function keys(list, x, y, on = g) { to = on; for (const [k, i, j, down, fill] of list) k === 'mouse' ? mouse(x + i * 17, y - 4 + j * 18, down) : cap(x + i * 17, y + j * 18, k === 'space' ? 46 : 14, down, k, fill); }
