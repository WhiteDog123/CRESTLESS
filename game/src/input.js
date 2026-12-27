/* 키와 마우스가 하는 일(kit/input.js) */
import { Input } from '../kit/input.js';
import { H, W, cv } from './core/config.js';
import { START } from './core/moves.js';
import { S } from './core/state.js';
import { dash, equip, guardPress, startReload } from './play/player.js';
import { EARLY, resume } from './play/waves.js';
import { draw } from './view/draw.js';
import { play } from './loop.js';

/* lock: 커서를 화면 안에 붙잡음. Esc 를 누르면 풀리며 멈춤 */
export const input = Input(cv, {
  lock: true, width: W, height: H, keys: ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyR', 'Space', 'ShiftLeft', 'ShiftRight', 'Digit1', 'Digit2'], held: S.keys, on: () => S.on,
  press(code) {
    if (S.dead) return;
    if (/^Key[WASD]$/.test(code) && S.swing && S.swing.d.spin && S.swing.t > 0.12) S.swing = null;
    if (code === 'Space' || code.startsWith('Shift')) dash();
    if (code === 'KeyR') startReload();
    if (code === 'Digit1') equip(1);
    if (code === 'Digit2') equip(2);
  },
  move(x, y) { S.moved += Math.hypot(x - S.mx, y - S.my); S.mx = x; S.my = y; },
  down(button) {
    if (!S.on) { play(); return; }
    if (S.dead) { if (S.deadT >= EARLY) { resume(); S.weapon = START; } /* 쓰러진 웨이브의 처음이나 체크포인트부터 */ return; }
    if (button === 0) S.lmb = 0.18;
    if (button === 2) { S.rmb = true; S.bloom = 1; if (S.weapon === 2) guardPress(); }
  },
  up(button) { if (button === 2) S.rmb = false; },
  leave() { S.on = false; S.boost = false; S.rmb = false; S.lmb = 0; draw(); },
});
