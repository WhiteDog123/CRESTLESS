/* 땅의 한 점에 해가 닿는지. 하늘(view/sky.js)을 불러오면 구름과 벽의 그늘이 꽂히고, 없으면 늘 해가 듦 */
import { DATA } from './config.js';
export const sun = { at: () => 1 }, sunAt = (x, y) => sun.at(x, y);
/* 그늘에도 있는 빛과, 해까지 더한 빛 */
export const SHADE = DATA.look.sky.shade, FULL = SHADE.map((v, i) => v + DATA.look.sky.sun[i]);
