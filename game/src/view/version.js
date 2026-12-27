/* 시작 화면 오른쪽 아래의 작은 버전 번호 */
import { H, W, g } from '../core/config.js';
import { VERSION } from '../core/version.js';
const FONT = { v: '000000000010001100010101000100', 0: '011010011001100110010110', 1: '010110010010010111', 2: '111000010010010010001111', 3: '111000010110000100011110', 4: '100110011111000100010001', 5: '111110001110000100011110', 6: '011010001110100110010110', 7: '111100010010001001000100', 8: '011010010110100110010110', 9: '011010011001011100010110', '.': '000001' }, TEXT = [...'v' + VERSION];
const wide = c => FONT[c].length / 6, LONG = TEXT.reduce((n, c) => n + wide(c) + 1, -1);
export function drawVersion(a = 0.7) {
  let x = W - 10 - LONG; const y = H - 16; g.globalAlpha = a;
  for (const c of TEXT) { const w = wide(c); [...FONT[c]].forEach((v, i) => { if (+v) { g.fillStyle = '#f6eedc'; g.fillRect(x + i % w, y + Math.floor(i / w), 1, 1); } }); x += w + 1; }
  g.globalAlpha = 1;
}
