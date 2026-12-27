// scene: teach-parry
/* 패링 시험판: 때림, 팔이 돎, 쇠추가 돌아와 멈춤, 막음, 터짐 */
import { lesson } from '../_teach.js';
export default function (G) {
  G.Story ||= {}; const { S, M, run, look, post, click, frozen, mouse } = lesson(G, true), cv = G.cv, W = cv.width, H = cv.height, all = [], front = () => { if (post()) look(post()); };
  const snap = () => { G.draw(); const c = Object.assign(document.createElement('canvas'), { width: W, height: H }); c.getContext('2d').drawImage(cv, 0, 0); all.push(c); };
  run(4, () => post() && post().age > 0.7); const e = post(); e.next = 5; Object.assign(S, { x: e.x - 70, y: e.y + 10 }); run(0.8, front); click(0); run(2, () => { front(); return e.back; }); snap();
  run(0.16, front); snap(); run(0.16, front); snap(); let i = 0; run(3, () => { front(); if (i++ % 8 === 0) click(0); return e.ball; }); snap(); run(4, () => { front(); if (i++ % 8 === 0) click(0); return frozen(); }); run(0.7); snap();
  mouse(2, true); run(0.12); snap(); run(0.3); mouse(2, false); snap(); run(3, () => e.out); run(0.06); snap(); run(0.2); snap();
  const c = Object.assign(document.createElement('canvas'), { width: W * 1.5, height: H * 1.5 }), g = c.getContext('2d'); all.forEach((o, i) => g.drawImage(o, W * .1, H * .1, W * .8, H * .8, i % 3 * W / 2, Math.floor(i / 3) * H / 2, W / 2, H / 2)); return c;
}
