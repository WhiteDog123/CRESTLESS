/* 화면이 그려질 때마다 도는 것(kit/loop.js) */
import { Loop } from '../kit/loop.js';
import { TIME } from './core/registry.js';
import { S } from './core/state.js';
import { step } from './play/step.js';
import { draw } from './view/draw.js';
import { frame as sound } from './sound/index.js';
import { Story } from './story/index.js';

/* 화면의 시간 → 게임의 시간 */
export const paced = d => { let v = 1; for (const k in TIME) v *= TIME[k](d); return d * v; };
const loop = Loop({ on: () => S.on, frame(dt) {
  const n = Math.ceil(S.speed), d = dt * S.speed / n; /* 치트키의 느리게, 빠르게 */
  if (Story.at) for (let i = 0; i < n && Story.at; i++) Story.frame(d); else { for (let i = 0; i < n; i++) step(paced(d)); sound(dt * S.speed); draw(); } /* 시작 화면이 도는 동안에는 그 장면이 대신함 */
} });
export function play() { if (S.on) return; S.on = true; loop.start(); }
