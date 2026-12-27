// 본게임의 주요 순간 여섯 장
import { kit } from '../_kit.js';
export default function (G) {
  const { S, draw, cv, hitFoe } = G, { run, boss } = kit(G), out = document.createElement('canvas'), W = 640, H = Math.round(W * cv.height / cv.width); out.width = W * 3; out.height = H * 2; const g = out.getContext('2d'); let n = 0;
  const snap = () => { S.on = true; draw(); draw(); g.drawImage(cv, n % 3 * W, (n / 3 | 0) * H, W, H); n++; };
  G.restart(0); run(3); snap(); G.restart(3); run(8, () => { S.hp = 70; }); snap(); G.restart(4); run(2.6); snap();
  boss(1); run(1); snap(); boss(1, { n: 2, state: 'rest', stun: 2, t: 1 }).v.fall = S.t; run(0.7, () => { draw(); }); snap(); boss(2); run(1.2, () => { S.hp = 100; }); snap(); return out;
}
