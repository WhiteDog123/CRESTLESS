// scene: teach
// 튜토리얼: 라이플의 자잘한 것, 다른 웨이브에서는 나오지 않음
import { lesson } from './_teach.js';
export default function (G) {
  const { check, WAVES } = G, { S, Story, Teach, M, seen, run, look, tap, post, up, click, start, mouse, key } = lesson(G), done = n => Teach.done.includes(n), front = () => { if (post()) look(post()); };
  Story.quit();
  start('rifle'); up('rifle'); run(3, () => M.on); { const q = Math.hypot(M.on.x - S.x, M.on.y - S.y); check('잔상이 곁에 섬', q > 60 && q < 100, q); }
  look(post()); click(0); run(0.4, front); check('사벨로는 넘어가지 않음', !done('rifle')); tap('Digit1'); run(0.05, front); check('라이플을 들면 조준부터 보임', M.on.t >= 0.55, M.on.t); run(0.2, front); click(0); run(0.4, front); check('겨누지 않은 한 발은 아직', !done('rifle') && S.ammo === 2, S.ammo); run(4, front); check('해낼 때까지 되풀이', M.on?.name === 'rifle' && !!post());
  mouse(2, true); run(0.8, front); click(0); run(0.3, front); mouse(2, false); check('모아 쏜 한 발로 해냄', done('rifle') && M.left.some(o => o.won), S.bloom);
  up('slash'); check('다음은 베기 허수아비', post()?.lesson === 'slash' && S.foes.length === 1);
  /* 다른 웨이브와 보스 앞에서는 나오지 않고, 붙잡지도 않음 */
  for (const w of [1, WAVES.length - 1]) { G.restart(w); G.startWave(w); S.hold = false; Teach.again('move'); seen.length = 0; run(4, () => { S.hp = 100; S.inv = 1; }); check(`${w + 1}번째 웨이브에서는 나오지 않음`, !seen.length && !post() && !S.hold && S.foes.length > 0, seen); } G.restart(0);
}
