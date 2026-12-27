// 본게임의 튜토리얼: 처음 하는 사람에게만 나오고, 해낸 것을 적어 두며, 도중에 구간을 건너뛰어도 웨이브가 막히지 않음
import { lesson } from './_teach.js';
export default async function (G) {
  const KEY = 'crestless:teach', kept = localStorage.getItem(KEY), { check } = G, { S, Teach, M, run, tap, land, look, post, up, click, mouse, key } = lesson(G), read = () => JSON.parse(localStorage.getItem(KEY) || '[]').join(), real = () => S.foes.filter(e => e.kind !== 'dummy').length;
  check('본게임에 켜져 있음', G.scene ? !!G.scene.teach : !!Teach);
  localStorage.removeItem(KEY); await Teach.start({ save: true }); check('처음에는 해낸 것이 없음', !Teach.done.length); land('move'); run(2.6); check('이동 시범', M.on?.name === 'move'); check('적은 아직', !real());
  key('KeyD'); run(0.5); key('KeyD', false); run(2.6); tap('Space'); run(0.2); check('해낸 것을 적음', read() === 'move,dash', read());
  await Teach.start({ save: true }); check('다시 열어도 이어짐', Teach.done.join() === 'move,dash'); up('rifle'); check('라이플부터', post()?.lesson === 'rifle');
  /* 허수아비가 서 있을 때 구간을 건너뜀 */
  tap('KeyK'); check('웨이브 끝내기가 막히지 않음', run(12, () => S.wave === 1 && real()) < 12, [S.wave, S.hold, S.foes.map(e => e.kind)].join(' ')); check('허수아비가 남지 않음', !post());
  G.restart(3); run(0.5); check('다른 웨이브에는 없음', !post() && !M.on);
  /* 도중에 쓰러지면 다시 그 동작부터 */
  G.restart(0); up('rifle'); check('다시 해도 라이플부터', post()?.lesson === 'rifle' && !real());
  Teach.again('none'); await Teach.start({ save: true }); land('none'); run(3, () => real()); check('다 해 본 사람은 곧바로 첫 웨이브', real() > 0 && !post() && !M.on);
  kept === null ? localStorage.removeItem(KEY) : localStorage.setItem(KEY, kept);
}
