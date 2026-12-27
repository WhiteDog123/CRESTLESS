/* 동작을 해낸 순간, 어느 동작에나 깔리는 효과: 키 그림이 눌려 박히며 금빛이 되고, 박히는 그때(HIT) 기사의 발밑에서 빛의 고리가 퍼짐. 소리 learned 와 때가 같음 */
import { pane } from '../art/shapes.js';
import { K, g } from '../core/config.js';
import { ACTS } from './acts.js';
import { keys } from '../view/keys.js';
export const HIT = 0.075, STAY = 1.02;
const { cos, sin, PI, max, min, round } = Math, N = 120, cl = v => max(0, min(1, v)), out = v => 1 - (1 - cl(v)) ** 3, made = new Map();
/* 키 그림과, 그것을 금빛으로 물들인 것 */
function caps(name) {
  if (made.has(name)) return made.get(name); const plain = pane(N, N), gold = pane(N, N), x = gold.getContext('2d'); keys(ACTS[name].keys(ACTS[name].last), N / 2, N / 2, plain.getContext('2d')); x.drawImage(plain, 0, 0);
  for (const [how, c] of [['saturation', '#808080'], ['multiply', '#ffce52']]) { x.globalCompositeOperation = how; x.fillStyle = c; x.fillRect(0, 0, N, N); } x.globalCompositeOperation = 'destination-in'; x.drawImage(plain, 0, 0); made.set(name, [plain, gold]); return made.get(name);
}
/* u 해낸 뒤의 시간. x, y 는 키 그림의 가운데 */
export function sealed(name, u, x, y) {
  const [plain, gold] = caps(name), down = u < HIT ? round(-7 * (1 - (u / HIT) ** 2)) : u < 0.13 ? 3 : 0, X = round(x - N / 2), Y = round(y - N / 2) + down, a = 1 - cl((u - 0.8) / 0.22), v = cl((u - HIT) / 0.28); g.globalAlpha = a; g.drawImage(u < HIT ? plain : gold, X, Y);
  if (u >= HIT && u < HIT + 0.05) { g.globalCompositeOperation = 'lighter'; g.drawImage(gold, X, Y); g.globalCompositeOperation = 'source-over'; }
  if (v > 0 && v < 1) for (let i = 0; i < 12; i++) { const q = (i + 0.5) / 6 * PI, r = 26 + 20 * out(v), l = 12 * (1 - v); g.fillStyle = i % 2 ? '#ffd36a' : '#fff6d2'; for (let k = 0; k < l; k += 2) g.fillRect(round(x + cos(q) * (r + k) * 1.15) - 1, round(y - 2 + sin(q) * (r + k) * 0.85) - 1, 2, 2); }
  g.globalAlpha = 1;
}
/* 땅의 고리. x, y 는 땅의 자리 */
export function wave(t, x, y) {
  const u = t - HIT; if (u < 0) return;
  for (const [late, far, c, w0] of [[0, 165, '#eafcff', 5], [0.09, 120, '#8fe6f2', 3]]) { const v = (u - late) / 0.6; if (v <= 0 || v >= 1) continue; const r = 12 + far * out(v), w = max(1, round(w0 * (1 - v))), n = round(r * 3.4); g.fillStyle = c; g.globalAlpha = 0.95 * (1 - v) ** 0.8; for (let i = 0; i < n; i++) { const q = i / n * 2 * PI; g.fillRect(round((x + cos(q) * r) / 2) * 2, round((y * K + sin(q) * r * K) / 2) * 2, 2, w); } }
  if (u < 0.12) { g.globalAlpha = 0.5 * (1 - u / 0.12); g.fillStyle = '#eafcff'; g.beginPath(); g.ellipse(x, y * K, 34, 20, 0, 0, 7); g.fill(); } g.globalAlpha = 1;
}
