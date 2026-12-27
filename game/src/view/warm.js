/* 처음 쓰는 그리기 방식은 그래픽 장치가 준비하느라 0.05초 넘게 멈칫함(첫 부스트의 고리가 그랬음)
   게임을 열 때 한 번씩 그려 미리 준비시키고, 떠 둔 화면을 도로 덮어 흔적을 남기지 않음 */
import { Hero } from '../art/knight.js';
import { H, TAU, W, cv, g } from '../core/config.js';
import { warmArrive } from '../fx/arrive.js';
import { warmBlast } from '../fx/blast.js';
import { warmDash } from '../fx/dash.js';
import { warmRam } from '../fx/ram.js';
import { warmDirt } from '../fx/ground.js';
import { warmGlare } from '../fx/glare.js';
import { warmHeat } from '../fx/heat.js';
import { warmLane } from '../fx/lane.js';
import { warmWeight } from '../fx/weight.js';
import { line } from './brush.js';
import { rockPics } from './broken.js';

export function warmUp() {
  const keep = document.createElement('canvas'); keep.width = cv.width; keep.height = cv.height; keep.getContext('2d').drawImage(cv, 0, 0);
  const x = W / 2, y = H / 2, faint = 'rgba(128,128,96,.01)'; g.save(); g.globalAlpha = 0.01;
  warmDash(); warmRam();
  warmDirt(); warmWeight(); const fire = warmBlast(); for (let i = 0; i < fire.count; i++) g.drawImage(fire.frame(i), 0, 0); /* 보스 최후의 불꽃 */
  warmArrive(); warmHeat(); warmGlare(); warmLane(); for (const set of rockPics()) for (const f of set) for (const im of f) g.drawImage(im, 0, 0); g.drawImage(Hero.ghost(), x - Hero.CX, y - Hero.GY);
  g.save(); g.translate(x, y); g.rotate(0.6); g.drawImage(Hero.art, -20, -20, 40, 40); g.restore(); /* 도는 조각 */
  g.globalAlpha = 1;
  for (const w of [0.5, 4, 9]) for (const r of [20, 60]) { g.strokeStyle = faint; g.lineWidth = w; g.beginPath(); g.ellipse(x, y, r, r * 0.6, 0, 0, TAU); g.stroke(); line(x - r, y, x + r, y + 9, faint, w); }
  g.fillStyle = faint; g.beginPath(); for (let i = 0; i < 12; i++) g.lineTo(x + Math.cos(i) * (20 + i * 4), y + Math.sin(i) * 30); g.fill(); /* 돌진 앞의 부채꼴 */
  g.globalCompositeOperation = 'lighter'; g.beginPath(); g.arc(x, y, 30, 0, 7); g.fill(); g.drawImage(Hero.art, x, y, 40, 40);
  for (const how of ['saturation', 'multiply']) { g.globalCompositeOperation = how; g.fillStyle = '#808080'; g.beginPath(); g.rect(0, 0, W, 40); for (let i = 0; i < 60; i++) { g.rect(0, 40 + i, 90, 1); g.rect(W - 90, 40 + i, 90, 1); } g.fill(); } /* 패링의 색 빠짐 */
  g.restore();
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false; g.drawImage(keep, 0, 0); g.restore();
}
