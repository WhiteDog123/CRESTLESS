// 쓰러짐: 모두 멈추고, 0.5초 뒤 클릭하면 바로 다시 시작
import { blind, kit } from './_kit.js';
export default function (G) { blind(G); /* 화면은 보지 않음 */
  const { S, takeHit, check, draw } = G, { run, mouse, key, boss } = kit(G);
  for (const [name, w, o] of [['라이플', 1, {}], ['사벨', 2, {}], ['부스트', 1, { boost: true, pow: 1, dx: 1, dy: 0, vx: 600 }]]) {
    const e = boss(1); Object.assign(S, { weapon: w, hp: 10, inv: 0, ...o }); S.shots.push({ x: S.x + 300, y: S.y, vx: -200, vy: 0, mine: false, from: 'boss', dmg: 12, h: 20 });
    const sh = S.shots.at(-1); draw(); takeHit(0, 25, 45); const at = [e.x, e.age, sh.x, S.cx].join();
    run(0.45, () => draw()); mouse(0, true); check(name + ': 0.5초 전 클릭은 무시', S.dead === 1); for (const k of ['Digit1', 'Digit2', 'Space']) key(k); run(0.7, () => draw());
    check(name + ': 적, 탄, 카메라가 멈춤', [e.x, e.age, sh.x, S.cx].join() === at); check(name + ': 무기가 그대로', S.weapon === w); run(5); check(name + ': 클릭을 기다림', S.dead === 1);
    mouse(0, true); check(name + ': 클릭하면 다시 시작', !S.dead && S.hp === 100 && !S.foes.length && S.ammo === 3); const a = S.ammo; run(0.6); check(name + ': 그 클릭으로 쏘지 않음', S.ammo === a); S.keys.clear();
  }
}
