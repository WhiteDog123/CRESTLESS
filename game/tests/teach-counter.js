// scene: teach-parry
// 시험판: 때리기만 하는 사람도 패링할 때를 만나고, 때려서는 끝나지 않고, 막으면 크게 터짐
import { lesson } from './_teach.js';
export default function (G) {
  G.Story ||= {}; const { check, note } = G, { S, M, Teach, run, look, post, click, frozen, mouse } = lesson(G), front = () => { if (post()) look(post()); };
  run(0.1); check('패링 차례부터', Teach.done.length === 4 && !Teach.done.includes('parry')); check('패링 허수아비', run(4, () => post() && post().age > 0.6) < 4 && post().lesson === 'parry');
  /* 쉬지 않고 때림 */
  const e = post(); e.next = 5; Object.assign(S, { x: e.x - 62, y: e.y }); let hits = 0, i = 0; const hit = G.FOES.dummy.hit; G.FOES.dummy.hit = function (...a) { hits++; return hit.apply(this, a); };
  const took = run(6, () => { front(); if (i++ % 8 === 0) click(0); return frozen(); }); note(`첫 멈춤까지 ${took.toFixed(2)}초, 때린 횟수 ${hits}`);
  check('때리면 쇠추가 돌아와 멈춤', frozen() && hits > 0 && took < 2.5, took); check('휘두르던 칼을 놓음', !S.swing && !S.lmb); check('때려서는 끝나지 않음', post() === e && !Teach.done.includes('parry')); check('다치지 않음', S.hp === 100);
  for (let k = 0; k < 5; k++) { click(0); run(0.2); } check('멈춘 동안 때려도 그대로', frozen() && !S.swing && M.on?.name === 'parry'); const rings = S.rings.length;
  mouse(2, true); run(0.4); mouse(2, false); check('막으면 해냄', Teach.done.includes('parry') && S.t - S.parryA < 1); let most = 0; run(0.8, () => { most = Math.max(most, S.rings.length); }); check('크게 터짐', !post() && most >= rings + 2, most);
  check('다시 처음부터', run(6, () => post() && !Teach.done.includes('parry')) < 6);
  /* 때리지 않는 사람 */
  run(1); check('가만히 있어도 쇠추가 옴', run(8, () => { front(); return frozen(); }) < 8 && post().ball && !post().ball.back);
}
