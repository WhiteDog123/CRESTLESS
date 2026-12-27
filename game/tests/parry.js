// 패링 판정: 닿기 전 0.25초부터 닿은 뒤 0.1초까지. 짧게 눌러도 같음
import { kit } from './_kit.js';
export default function (G) {
  const { S, P, check, DATA } = G, { run, mouse, key, face, boss, foe, calm } = kit(G), F = 1 / 120;
  const bullet = () => { calm({ weapon: 2, hold: true, foes: [] }); S.shots = [{ x: S.x + 200, y: S.y, vx: -300, vy: 0, mine: false, from: 'shoot', dmg: 12 }]; return { x: S.x + 200, y: S.y }; };
  /* at: 닿는 때를 0으로 본 누르는 때 */
  const go = (o, hit, at, hold, then) => { let t = 0, down = 0, up = 0; while (t < hit + 0.6) { S.stop = 0; face(o); if (!down && t >= hit + at) { mouse(2, true); down = t || F; } if (down && !up && t >= down + hold) { mouse(2, false); up = 1; if (then) then(); } G.step(F); t += F; } mouse(2, false); };
  const touch = 176 / 300;
  for (const [at, hold, ok] of [[-0.3, 9, 0], [-0.23, 9, 1], [-0.23, 0.05, 1], [-0.1, 0.05, 1], [0.05, 0.05, 1], [0.08, 9, 1], [0.13, 9, 0]]) { go(bullet(), touch, at, hold); check(`총탄, ${at}초에 ${hold < 1 ? '톡' : '길게'}`, (S.hp === 100) === !!ok, S.hp); }
  go(bullet(), touch, -0.2, 0.05, () => key('Digit1')); check('누른 뒤 라이플로 바꾸면 끝남', S.hp === 88, S.hp); S.hold = false;
  /* 돌격기 */
  for (const [at, ok] of [[-0.2, 1], [0.05, 1], [0.14, 0]]) { const e = foe('charge', 230, { state: 'wind', t: 0.4, go: 1 }); S.weapon = 2; let st = 0; const s0 = G.FOES.charge.step; G.FOES.charge.step = (q, dt) => { s0(q, dt); st = Math.max(st, q.stun); }; go(e, 0.4 + 194 / 620, at, 9); G.FOES.charge.step = s0; check(`돌진, ${at}초`, (st > 0) === !!ok && (S.hp === 100) === !!ok, `기절 ${st} 체력 ${S.hp}`); }
  S.hold = false;
  /* 쓰러질 피해도 늦은 패링으로 살아남 */
  for (const [late, live] of [[0.05, true], [9, false]]) { const e = boss(1, { n: 2, t: 0.35 }); S.weapon = 2; S.hp = 20; let hit = 0, t = 0, d = 0; while (t < 1.2) { face(e); G.step(F); t += F; if (!hit && S.hp < 20) hit = t; if (hit && !d && t >= hit + late) { mouse(2, true); d = 1; } } mouse(2, false); check(`체력 20에서 보스 돌진, ${live ? '늦은 패링' : '안 누름'}`, live ? S.hp === 20 && !S.dead && e.stun > 0 : S.dead === 1, S.hp); }
  check('데이터의 값이 들어감', P.parry === DATA.player.parry && DATA.player.parry === 0.25);
}
