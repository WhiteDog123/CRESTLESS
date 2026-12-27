/* 라이플 시범에서 '멈춰야 모인다': 과녁에 뜬 조준원이 걷는 동안에는 넓게 흔들리고, 멈추면 오므라들어 금색으로 잠김. 쏘는 빛은 과녁까지 뻗음
   모양은 게임의 커서(view/hud.js 의 갈고리 셋)를 닮게. A 는 acts.js 의 rifle */
import { K, g } from '../core/config.js';
import { P } from '../core/tune.js';
const { cos, sin, PI, max, round, hypot, atan2 } = Math, cl = v => max(0, Math.min(1, v)), PALE = '#eafcff', BLUE = '#8fe6f2', GOLD = '#ffd36a';
const dot = (x, y, w, c, a) => { g.globalAlpha = a; g.fillStyle = c; g.fillRect(round(x), round(y), w, w); };
function ring(r, lock, x, y, a) {
  const n = round(r * 5), c = lock ? GOLD : PALE; for (let i = 0; i < n; i++) if (i % 3) { const q = i / n * 2 * PI; dot(x + cos(q) * r, y + sin(q) * r, 1, lock ? GOLD : BLUE, 0.85 * a); }
  for (let k = 0; k < 3; k++) { const q = -PI / 2 + k * 2 * PI / 3; for (let j = 0; j < 9; j++) dot(x + cos(q) * (r + j) - 1, y + sin(q) * (r + j) - 1, j > 5 ? 4 : 2, c, a); } dot(x - 1, y - 1, 2, c, a);
}
/* t 시범의 시각, (x, y) 잔상의 발밑과 e 과녁. 모두 화면의 세로로 */
export function aiming(A, t, x, y, e, a) {
  const [go, stop] = A.walk, tx = e.x, ty = e.y * K - 28;
  if (t > A.aim && t < A.fire) { const walk = t > go && t < stop, open = t < stop ? 1 : cl(1 - (t - stop) / P.shrink), sway = walk ? 1 : 0; ring(9 + 52 * open + 4 * sway * sin(t * 26), !open, tx + 5 * sway * sin(t * 17), ty, a); }
  const u = (t - A.fire) / 0.28; if (u < 0 || u > 1) { g.globalAlpha = 1; return; }
  const q = atan2(e.y - y / K, e.x - x), mx = x + cos(q) * 62, my = y - 20 + sin(q) * 62 * K, d = hypot(tx - mx, ty - my), w = round(5 * (1 - u)) + 1; g.fillStyle = PALE; g.globalAlpha = (1 - u) * a;
  for (let k = 0; k < d; k += 2) g.fillRect(round(mx + (tx - mx) * k / d), round(my + (ty - my) * k / d) - (w >> 1), 2, w);
  for (let i = 0; i < 12; i++) { const b = i / 12 * 2 * PI, r = 10 + 46 * (1 - (1 - u) ** 3); dot(tx + cos(b) * r, ty + sin(b) * r * 0.8, 3, i % 2 ? GOLD : PALE, (1 - u) * a); } g.globalAlpha = 1;
}
