/* 어두운 첫 화면에서 클릭을 기다리는 동안, 다음 장면들을 한 장씩 미리 그려 둠
   처음 쓰는 그리기 방식은 그래픽 장치가 준비하느라 0.1초 넘게 멈칫하기 때문(view/warm.js 와 같은 까닭)
   그린 것은 떠 두고 곧바로 어두운 화면으로 덮으므로 보이지 않음. 뜬 그림을 1만분의 1쯤 섞어 두어야 브라우저가 필요 없는 그림으로 여겨 건너뛰지 않음 */
import { pane } from '../art/shapes.js';
import { cv, g } from '../core/config.js';
import { light } from './light.js';
import { land } from './land.js';
import { OPEN, cut } from './logo.js';
import { title } from './title.js';

const jobs = () => [
  ...[0.2, OPEN + 0.02, OPEN + 0.12, OPEN + 0.5].map(t => () => cut(t, 0)),
  ...[-0.1, 0.45, 0.53, 0.6, 0.75, 0.95, 1.05, 1.3].map(t => () => title(t, 0)),
  () => land.warm(),
  () => light.warm(),
];
let left = jobs(), was = null;
/* show 바로 앞에서 부름. 한 프레임에 하나씩 */
export function ready() {
  const job = left.shift(); if (!job) { was = null; return; }
  g.save(); job(); g.restore();
  was ||= pane(8, 8); was.getContext('2d').drawImage(cv, 0, 0, 8, 8);
}
/* 어두운 화면을 그린 뒤에 부름 */
export function done() { if (!was) return; g.save(); g.globalAlpha = 0.002; g.drawImage(was, 0, 0, 1, 1); g.restore(); }
