// scene: teach
// 튜토리얼: 라이플을 들었거나 막고 있을 때의 쇠추, 피하거나 달아날 때, 도중에 다시 시작
import { lesson } from './_teach.js';
import { EDGE, ROCKS, gap } from '../src/core/state.js';
export default function (G) {
  const { check, note } = G, { S, Story, Teach, M, seen, run, look, land, tap, post, up, click, start, frozen, mouse, key } = lesson(G), done = n => Teach.done.includes(n);
  Story.quit();
  for (const [who, f] of [['라이플', () => tap('Digit1')], ['막고 있던 중', () => mouse(2, true)], ['방금 누름', null]]) {
    start('parry'); up('parry'); if (f) f(); if (who === '라이플') check('라이플로 바꿈', S.weapon === 1); run(8, () => { if (!f && M.grip && M.slow < 0.5 && !frozen()) S.lastGuard = S.t; return frozen(); }); check(who + ': 멈춤', frozen());
    if (who === '라이플') { click(2); run(0.5); check('라이플로는 풀리지 않고 2를 보임', frozen() && M.on.swap); tap('Digit2'); run(0.2); check('사벨로 바꾸면 패링 시범', frozen() && !M.on.swap); }
    mouse(2, false); mouse(2, true); run(0.4); mouse(2, false); check(who + ': 누르면 성공', done('parry') && S.hp === 100, S.hp);
  }
  /* 쉬지 않고 움직이고 대시하는 사람: 잔상이 곁을 따라다니며 시범을 다 보인 뒤에야 넘어감 */
  land('move'); { let off = 0, at = {}, dir = 0; key('KeyD'); const t = run(12, i => { if (Math.round(i * 60) % 90 === 0) { key(['KeyD', 'KeyA'][dir % 2], false); key(['KeyD', 'KeyA'][++dir % 2]); tap('Space'); } if (M.on && M.on.a > 0.9) off = Math.max(off, Math.hypot(M.on.x - S.x, M.on.y - S.y)); for (const n of Teach.done) at[n] ||= i; return Teach.done.length === 2; }); for (const k of ['KeyA', 'KeyD']) key(k, false);
    check('쉬지 않고 움직여도 두 시범이 모두 나옴', seen.join() === 'move,dash' && t < 12, seen + ' ' + t); check('시범이 끝난 뒤에야 해냄', at.move > 2 && at.dash > at.move + 1.5, JSON.stringify(at)); check('잔상이 곁을 따라다님', off < 240, off); run(1); note(off.toFixed(0)); }
  /* 쇠추가 오는 동안 대시: 다치지 않고 다시 침 */
  start('parry'); up('parry'); run(6, () => post().ball); let hurt = 0; const back = post().x < S.x ? 'KeyD' : 'KeyA'; note('허수아비까지 ' + (post().x - S.x).toFixed(0) + ', ' + (post().y - S.y).toFixed(0)); key(back); tap('Space'); run(0.6, () => { hurt = Math.max(hurt, S.hurt); }); key(back, false); check('피해도 다치지 않음', S.hp === 100 && !hurt && !done('parry')); const far = Math.hypot(post().x - S.x, post().y - S.y), old = post(); check('쇠추가 닿지 않는 곳', far > 116, far); run(6, () => post() && post() !== old); check('곁으로 옮겨 솟음', post() && post() !== old && Math.hypot(post().x - S.x, post().y - S.y) < 116); run(8, frozen); check('옮긴 뒤에도 멈춤', frozen());
  /* 쇠추가 오는 중에 멀리 달아나면 멈추지 않고 헛돎 */
  start('parry'); up('parry'); run(6, () => post().ball); S.x += post().x > S.x ? -300 : 300; run(0.3); check('닿지 않는 곳에서는 시간이 멈추지 않음', !post().ball && M.slow === 1, M.slow);
  start('parry'); up('parry'); run(8, frozen);
  /* 멈춘 동안 다시 시작 */
  G.restart(0); run(0.3); check('다시 시작하면 시간이 풀림', M.slow > 0.9 && S.t > 0, M.slow); up('parry'); check('허수아비가 다시 솟음', !!post());
  /* 뜰의 구석과 바위 곁에서도 설 자리가 있음 */
  for (const [x, y] of [[60, 130], [EDGE.x1 - 10, 130], [60, EDGE.y1 - 10], [EDGE.x1 - 10, EDGE.y1 - 10], [EDGE.x1 / 2, 130], ...ROCKS.slice(0, 6).map(o => [o.x, o.y + 60])]) for (const n of ['slash', 'parry', 'rifle']) {
    start(n); Object.assign(S, { x: Math.min(EDGE.x1, x), y: Math.max(EDGE.y0, Math.min(EDGE.y1, y)) }); run(3, () => post()); const e = post(), d = e && Math.hypot(e.x - S.x, e.y - S.y); check(`${n} 자리 ${Math.round(x)},${Math.round(y)}`, e && e.x > EDGE.x0 && e.x < EDGE.x1 && e.y > EDGE.y0 && e.y < EDGE.y1 && ROCKS.every(o => gap(o, e.x, e.y) > 18), d);
  }
}
