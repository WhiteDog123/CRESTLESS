// 기사 머리: 위 두 줄은 부서진 단계 0~3을 두 방향에서, 아래 두 줄은 쓰러지는 순간을 여섯 방향에서 확대
import { kit } from '../_kit.js';
export default function (G) {
  const { S, draw, cv, takeHit } = G, { run, calm } = kit(G), out = document.createElement('canvas'), k = cv.width / 680; out.width = 1500; out.height = 1080; const g = out.getContext('2d'); g.imageSmoothingEnabled = false;
  const snap = (x, y, r) => { S.on = true; draw(); const sx = S.x - S.cx, sy = S.y * 0.6 - S.cy; g.drawImage(cv, (sx - r) * k, (sy - 30 - r) * k, r * 2 * k, r * 2 * k, x, y, 250, 250); };
  const aim = a => { S.face = S.way = a; S.mx = S.x - S.cx + Math.cos(a) * 200; S.my = S.y * 0.6 - 20 - S.cy + Math.sin(a) * 120; };
  calm(); S.hold = true; S.foes = [];
  [100, 50, 25, 5].forEach((hp, i) => { S.hp = hp; for (const [row, a] of [[0, 1.1], [1, 2.3]]) { aim(a); run(0.4); snap(i * 250, row * 270, 45); } });
  for (let i = 0; i < 6; i++) for (const [row, t] of [[2, 0.6], [3, 0.9]]) { calm(); S.hold = true; S.foes = []; aim(i * Math.PI / 3 + 0.5); run(0.3); S.hp = 10; S.inv = 0; takeHit(0, 25, 45); for (let j = 0; j < 60 && S.deadT < t; j++) { run(1 / 60); draw(); } snap(i * 250, row * 270, 45); }
  S.hold = false; return out;
}
