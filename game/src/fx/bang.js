/* 어디서 얼마나 세게 터졌는지를 아는 한 곳. fx/blast.js 가 잔해가 터지는 순간 적고, 충격파(heat)처럼 폭발에 답하는 그림이 읽어 감
   단계와 상관없이 늘 적음. 규칙과 S 의 값은 건드리지 않음 */
import { DATA } from '../core/config.js';
import { FOES } from '../core/registry.js';

const LAST = 6; /* 이보다 오래된 폭발은 잊음. 잔해의 아지랑이가 사라지고도 남는 시간 */
/* w 잔해, x y 자리, grade 0 보통, 1 과부하, 2 보스, t 터진 뒤의 시간. 보스는 정적이 끝날 때가 0 */
export const bangs = [];
export function bang(w) { const grade = FOES[w.kind].heavy ? 2 : w.how === 'overload' ? 1 : 0; bangs.push({ w, x: w.x, y: w.y, grade, t: grade > 1 ? -DATA.look.blast.hold : 0 }); }
export function bangStep(dt) { for (const o of bangs) o.t += dt; while (bangs.length && bangs[0].t > LAST) bangs.shift(); }
export function bangReset() { bangs.length = 0; }
