import { snapTo as snapBy, stick as stickTo } from '../../kit/camera.js';
import { Hero } from '../art/knight.js';
import { DATA, K, MH, MW, TAU, VH, W, dpr, g } from '../core/config.js';
import { STAGES } from '../core/stages.js';
import { S } from '../core/state.js';

export const line = (x1, y1, x2, y2, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
export const ell = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r, r * K, 0, 0, TAU); g.fill(); };
export const box = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
export function body(x, y, c, top, r = 15, h = 34, z = 0) {
  const sy = y * K - z;
  ell(x, sy - 4, r, c); box(x - r, sy - h, r * 2, h - 4, c); ell(x, sy - h, r, top);
}
export const snapTo = v => snapBy(v, dpr);
export const stamp = (img, x, y) => g.drawImage(img, snapTo(x - Hero.CX), snapTo(y * K - Hero.GY));
/* 화면을 옮기는 거리. smooth: 기사가 그려지는 자리(stamp)를 먼저 모니터 도트에 맞추고 화면을 거기에 붙임. 따로 맞추면 둘의 끝자리가 어긋나 기사가 한 도트씩 떨림 */
const stick = (at, v, end, low = 0) => STAGES.smooth ? stickTo(at, v, low, end, dpr) : snapTo(v);
const roof = () => STAGES.depth && STAGES.light ? -DATA.look.depth.rise : 0; /* depth 에서는 위쪽 끝에서 담 너머까지 올라감(view/depth.js 의 over) */
export const shiftX = () => stick(S.x - Hero.CX, S.cx, MW - W), shiftY = () => stick(S.y * K - Hero.GY, S.cy, MH * K - VH, roof());
export { hash as toss } from '../art/shapes.js';
export const dot = (x, y, s, c, a = 1) => { g.globalAlpha = a; box(Math.round(x - s / 2), Math.round(y - s / 2), Math.ceil(s), Math.ceil(s), c); g.globalAlpha = 1; };
