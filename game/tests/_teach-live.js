// scene: teach
// 튜토리얼을 실제 시간으로 착지부터 첫 웨이브까지 돌리며 멈칫하는 곳을 잼. GPU=1 node game/tools/test.mjs _teach-live
import { play } from '../src/loop.js';
import { kit } from './_kit.js';
export default async function (G) {
  const { S, Story, Teach, check, note } = G, { M } = Teach, { key, mouse } = kit(G), gaps = [], log = []; let last = performance.now(), was = '', n = 0; const from = last;
  const wait = async (f, most = 20) => { const t0 = performance.now(); while (!f() && performance.now() - t0 < most * 1000) await new Promise(r => requestAnimationFrame(t => { const d = t - last; last = t; n++; const at = Story.at || M.on?.name || '-'; if (d > 34) gaps.push(`${Math.round(d)}ms(${at} ${((t - from) / 1000).toFixed(2)}초 ${S.t - S.parryA < 1 ? "패링 뒤" : ""})`); if (at !== was) { was = at; log.push(`${((t - from) / 1000).toFixed(1)}초 ${at}`); } r(); })); return f(); }, rest = s => { const t = performance.now() + s * 1000; return wait(() => performance.now() > t); };
  if (location.hash !== 'x') { const { ready, done } = await import('../src/story/ready.js'); for (let i = 0; i < 90; i++) { ready(); G.draw(); done(); await new Promise(requestAnimationFrame); } last = performance.now(); }
  mouse(1, true); mouse(1, false); /* 사람은 화면을 눌러 시작함. 첫 클릭에 초점이 옮겨 가며 한 번 멈칫하므로 미리 */
  play(); check('이동 시범', await wait(() => M.on?.name === 'move')); await rest(1.8); key('KeyD'); await rest(0.5); key('KeyD', false); check('대시 시범', await wait(() => M.on?.name === 'dash')); await rest(1.4); key('Space'); key('Space', false);
  const post = () => S.foes.find(e => e.kind === 'dummy'), look = () => { const e = post(); if (e) { S.mx = e.x - S.cx; S.my = e.y * 0.6 - 20 - S.cy; } }, up = n => wait(() => { look(); return M.on?.name === n; });
  check('라이플 시범', await up('rifle')); await rest(3.3); key('Digit1'); key('Digit1', false); mouse(2, true); await wait(() => { look(); return S.bloom <= 0; }, 1.2); mouse(0, true); mouse(0, false); await rest(0.4); mouse(2, false); check('쏨', Teach.done.includes('rifle'));
  check('베기 시범', await up('slash')); key('Digit2'); key('Digit2', false); await rest(2); for (let i = 0; i < 3; i++) { look(); mouse(0, true); mouse(0, false); await rest(0.35); } check('벰', Teach.done.includes('slash')); check('쇠추가 멈춤', await wait(() => M.slow === 0)); await rest(1); mouse(2, true); await rest(0.5); mouse(2, false); check('첫 패링', Teach.done.includes('parry') && S.hp === 100);
  check('모두 해냄', Teach.done.length === 5); check('첫 웨이브', await wait(() => S.foes.some(e => e.kind === 'shoot'), 6)); await rest(1);
  note(log.join(', ')); note(`1초에 ${(n / (performance.now() - from) * 1000).toFixed(0)}장, 34ms 를 넘긴 곳: ${gaps.join(', ') || '없음'}`); S.on = false;
}
