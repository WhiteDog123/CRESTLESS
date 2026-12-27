/* 타격(strike 단계)의 땅: 벨 때 뒷발이 땅을 밀어 흙이 조금 튐. 자세는 art/strike.js. 규칙과 S 의 값은 건드리지 않음 */
import { CUT, RUT } from '../art/dirt.js';
import { strike } from '../art/strike.js';
import { DATA } from '../core/config.js';
import { S } from '../core/state.js';
import { clod, from, grassy, press, puff, rnd } from './ground.js';
const { sin, cos, PI } = Math, D = DATA.look.strike; let pushed = null;

export const slammed = () => { strike.ram = S.t; };
export function strikeStep() {
  const w = S.swing; if (!w || w === pushed || w.t <= (w.i === 2 ? 0.09 : 0.03) || S.boost && w.i < 2) return; pushed = w; from('strike');
  const c = cos(w.a), s = sin(w.a), x = S.x - c * 17 - s * 6, y = S.y - s * 17 + c * 6, pics = grassy(x, y) ? RUT : CUT;
  for (let i = 0; i < 5; i++) press(pics[i % 4], x - c * i * 2.4, y - s * i * 2.4, D.life);
  for (let i = 0; i < D.dirt * (w.i === 2 ? 1.6 : 1); i++) { const q = w.a + PI + rnd(-0.6, 0.6), v = rnd(30, 110); clod(x, y, cos(q) * v, sin(q) * v, rnd(50, 130), false, 2); }
  for (let i = 0; i < 2; i++) puff(x, y, 0, -c * rnd(30, 70), -s * rnd(30, 70), rnd(3, 8), rnd(3, 4.5), rnd(0.25, 0.4), 4);
}
export function strikeReset() { strike.ram = -9; pushed = null; }
