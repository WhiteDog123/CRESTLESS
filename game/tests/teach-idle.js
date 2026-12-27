// scene: teach
// 튜토리얼: 가만히 있는 사람과 이미 해 본 사람
import { F } from './_kit.js';
import { lesson } from './_teach.js';
export default function (G) {
  const { WAVES, STEPS, check, note } = G, { bare: plain, S, Story, Teach, M, seen, tick, run, look, land, tap, start, frozen, mouse, key } = lesson(G);
  /* 가만히 있는 사람 */
  land('move'); run(12); check('가만히 있으면 이동 시범을 되풀이하며 기다림', M.on?.name === 'move' && !S.foes.length && S.hp === 100);
  /* 계속 움직이는 사람: 어느 시범이든 해낼 때까지 사라지지 않고 곁을 따라다님 */
  for (const n of ['rifle', 'slash']) {
    start(n); run(8, () => M.on); let all = 0, gone = 0, away = 0; const go = ['KeyD', 'KeyS', 'KeyA', 'KeyW'];
    run(6, () => { S.keys.clear(); S.keys.add(go[(all / 45 | 0) % 4]); all++; if (!M.on) gone++; else if (all > 30) away = Math.max(away, Math.hypot(M.on.x - S.x, M.on.y - S.y)); });
    S.keys.clear(); check(n + ': 움직이는 동안 잔상이 사라지지 않음', !gone, gone); check(n + ': 곁을 따라다님', away < 170, away);
  }

  /* 이미 해 본 사람: 튜토리얼을 뺀 게임과 한 프레임도 다르지 않아야 함 */
  const play = bare => { const T = bare && STEPS.teach; const rows = []; land('none'); if (bare) delete STEPS.teach; for (let i = 0; i < 1200; i++) { if (i === 60) key('KeyD'); if (i === 90) { key('KeyD', false); tap('Space'); } if (i % 97 === 0) { mouse(0, true); mouse(0, false); } if (i % 61 === 0) { mouse(2, true); mouse(2, false); } if (bare) plain(); else tick(); if (i % 10 === 0) rows.push([S.x, S.y, S.hp, S.foes.length, S.shots.length, ...S.foes.flatMap(e => [e.x, e.y, e.hp])].map(v => +v.toFixed(4)).join()); } if (T) { const rest = { ...STEPS }; for (const k in STEPS) delete STEPS[k]; Object.assign(STEPS, { teach: T }, rest); } return rows; };
  S.t = 100; const a = play(false); check('해 본 사람에게는 아무것도 안 보임', !seen.length && !M.left.length); S.t = 100; const c = play(true); const k = a.findIndex((r, i) => r !== c[i]); check('해 본 사람의 싸움은 지금 게임과 같음', k < 0, k + ': ' + a[k] + ' / ' + c[k]); note('적 ' + S.foes.length + '대까지 비교');
}
