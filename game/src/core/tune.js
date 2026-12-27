/* 조절할 수 있는 수치. data/player.js 의 값에서 시작하고, 화면 아래의 막대(panel.js)가 있으면 그것이 바꿈 */
import { DATA } from './config.js';
export const P = { boostUse: 30, regen: 40, ...DATA.player };
