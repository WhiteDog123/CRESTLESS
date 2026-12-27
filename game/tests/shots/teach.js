// scene: teach
/* 튜토리얼의 허수아비 셋을 차례로 한 장에 */
import { lesson } from '../_teach.js';
export default function (G) {
  const { S, Teach, M, run, look, land, tap, post, up, click, frozen, mouse, key } = lesson(G, true), cv = G.cv, W = cv.width, H = cv.height, all = [], front = () => { if (post()) look(post()); }, snap = () => { G.draw(); const c = Object.assign(document.createElement('canvas'), { width: W, height: H }); c.getContext('2d').drawImage(cv, 0, 0); all.push(c); };
  land('rifle'); up('rifle'); run(3, () => { front(); return M.on; }); run(1.2, front); snap(); tap('Digit1'); mouse(2, true); run(0.9, front); click(0); run(0.15, front); snap(); run(0.3); snap(); mouse(2, false);
  up('slash'); tap('Digit2'); run(3, () => M.on); run(0.5, front); snap(); click(0); run(0.33, front); snap(); click(0); run(0.33, front); snap(); click(0); run(0.3, front); snap(); run(0.3); snap();
  up('parry'); run(6, () => { front(); return frozen(); }); run(0.7); snap(); mouse(2, true); run(0.12); snap(); run(0.35); mouse(2, false); snap();
  run(5, () => S.foes.some(e => e.kind === 'shoot' && !(e.drop > 0))); snap();
  const c = Object.assign(document.createElement('canvas'), { width: W * 2, height: H * 5 / 1.5 }), g = c.getContext('2d'); all.forEach((o, i) => g.drawImage(o, i % 3 * W / 1.5, Math.floor(i / 3) * H / 1.5, W / 1.5, H / 1.5)); return c;
}
