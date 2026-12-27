// 미리 그려 두기(view/warm.js)가 화면에 흔적을 남기지 않는지
import { warmUp } from '../src/view/warm.js';
export default function (G) {
  const { S, cv, draw, check } = G, g = cv.getContext('2d'), look = () => new Uint32Array(g.getImageData(0, 0, cv.width, cv.height).data.buffer);
  S.on = true; draw(); const a = look(); warmUp(); const b = look(); let n = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) n++;
  check('화면이 그대로', n === 0, n);
}
