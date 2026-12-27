// 어디에서 이겨도 기사와 창이 한 화면에 들어오고 창이 빈 땅에 꽂힘. 그리지 않고 규칙만 돌림
import { F, kit } from './_kit.js';
export default function (G) {
  const { S, STEPS, LAYERS, Story, Ruin, MW, MH, check, note } = G, { boss } = kit(G), names = Object.keys(LAYERS.screen).join(), until = (f, max) => { for (let t = 0; !f() && t < max; t += F) G.step(F); };
  Story.watch(); const kill = () => { Story.quit(); const e = boss(2, { state: 'rest', t: 9 }); e.hp = 1; G.hitFoe(e, 50, 0, 0, G.ATTACK.saber); return e; };
  let stuck = 0, near = 0; const out = [];
  for (let i = 0; i < 120; i++) {
    const e = kill(), r = i % 3 ? 100 : 500; do { S.x = 70 + Math.random() * (MW - 140); S.y = 130 + Math.random() * (MH - 200); } while (Ruin.rocks.some(b => Ruin.gap(b, S.x, S.y) < 18));
    e.x = Math.max(70, Math.min(MW - 70, S.x + Math.cos(i) * r)); e.y = Math.max(130, Math.min(MH - 80, S.y + Math.sin(i) * r)); S.fx = S.x; S.fy = S.y;
    until(() => S.spear && S.spear.t > 2.5, 9); const o = S.spear, at = [o.x - S.cx, o.y * 0.6 - S.cy, S.x - S.cx, S.y * 0.6 - S.cy];
    if (at.some((v, k) => k % 2 ? v < 100 || v > 390 : v < 40 || v > 640)) out.push([S.x, S.y, ...at].map(Math.round).join(' ')); if (Ruin.rocks.some(b => Ruin.gap(b, o.x, o.y) < 10)) stuck++; if (Math.hypot(o.x - S.x, o.y - S.y) < 100) near++;
  }
  check('기사와 창이 화면 안에 있음', !out.length, out.length + ' / ' + out.slice(0, 6).join(' | ')); check('창이 바위에 꽂히지 않음', !stuck, stuck); check('창이 기사와 겹치지 않음', !near, near);
  /* 보스를 이긴 뒤에는 남은 탄이나 되돌릴 수 있던 치명타로 쓰러지지 않음 */
  kill(); until(() => S.foes[0].age > 1, 6); S.hp = 5; S.inv = 0; S.shots.push({ x: S.x + 60, y: S.y, vx: -400, vy: 0, mine: false, from: 'boss', dmg: 99 }); until(() => S.spear, 9); check('남은 탄에 쓰러지지 않음', !S.dead && S.hp === 5, S.hp);
  kill(); until(() => S.foes[0].age > 2.5, 6); S.hp = 0; S.late = { t: 0.5, ang: 0, lost: 20, kill: true, then() {} }; until(() => S.spear && S.spear.t > 3, 9); check('이긴 뒤에는 쓰러지지 않음', Story.at === 'light' && !S.dead && S.hp > 0, Story.at + ' ' + S.dead);
  Story.quit(); check('도중에 그만두면 되돌림', !S.hold && Object.keys(LAYERS.screen).join() === names); delete STEPS.ending; note('120곳');
}
