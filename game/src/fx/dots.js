/* 게임의 화면에 찍는 도트(kit/dots.js) */
import { Dots } from '../../kit/dots.js';
import { K, g } from '../core/config.js';

export { cl, out3 } from '../../kit/math.js';
export const { fit, rect, into, pic, px, streak, dash, spike, poly, hoop, disc } = Dots(g, K);
