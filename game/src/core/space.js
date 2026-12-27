/* 이 게임의 뜰에서 움직이고 부딪히기(kit/walls.js), 겨눈 자리 */
import { easeBy } from '../../kit/math.js';
import { Walls } from '../../kit/walls.js';
import { K, VH, W, Z } from './config.js';
import { EDGE, ROCKS, S } from './state.js';

export { clamp, diff } from '../../kit/math.js';
/* 매 프레임 k만큼 다가가는 그림을 화면의 빠르기와 상관없이 같은 시간에 바뀌게 함. pace.f 는 이번 프레임이 1/60초의 몇 배인지(play/step.js) */
export const pace = { f: 1 }, ease = k => easeBy(k, pace.f);
const walls = Walls({ boxes: ROCKS, edge: EDGE });
export const { pushOut, move, ray, block } = walls;
/* 기사에게 가는 길. 막히지 않았으면 null */
export const steer = (e, pad, wide, room) => walls.steer(e, S, pad, wide, room);
export const inView = e => { const x = e.x - S.cx, y = e.y * K - S.cy; return x > 10 && x < W - 10 && y > 24 && y < VH - 6; };
export const aim = () => ({ x: S.mx + S.cx, y: (S.my + S.cy + Z) / K });
