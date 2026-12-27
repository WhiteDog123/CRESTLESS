// 적의 착지(arrive): 떨어지는 중과 착지 앞뒤로 맞고 넘어지고 날아가고 부서져도, 밝은 겉모습과 돌진 예고와 함께 켜고 꺼도 규칙과 난수가 그대로인지
import { blind, kit, F } from './_kit.js';
export default function (G) { blind(G); /* 화면은 보지 않음 */
  const { S, STAGES, step, draw, check, hitFoe } = G, { calm } = kit(G), real = Math.random, all = { ...STAGES }; let seed = 1; Math.random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const down = (kind, x, y) => { G.spawn(kind); const e = S.foes.at(-1); Object.assign(e, { x: S.x + x, y: S.y + y, side: 1, cd: 99 }); return e; };
  const ready = s => { calm({ inv: 99 }); S.hold = true; S.foes = []; S.wrecks = []; S.t = 50; seed = s; };

  /* 떨어지는 중, 닿은 직후, 일어서는 중에 맞고, 넘어지고, 날아가고, 세 가지로 부서짐 */
  const play = () => {
    ready(77); const e = ['shoot', 'charge', 'shoot', 'charge', 'shoot', 'charge', 'shoot'].map((k, i) => down(k, Math.cos(i * 0.9) * 170, Math.sin(i * 0.9) * 170)), log = [];
    const at = { 36: () => hitFoe(e[0], 1, 0, 100, 'bullet'), 38: () => { e[1].hp = 1; hitFoe(e[1], 9, 1, 100, 'cut'); }, 40: () => { e[2].hp = 1; hitFoe(e[2], 9, 2, 100, 'bullet'); }, 43: () => { e[3].stun = 0.4; }, 45: () => { e[4].fly = 0.3; e[4].kx = 300; }, 47: () => { e[5].hp = 1; hitFoe(e[5], 9, 0, 100, 'impact'); }, 52: () => { e[6].hp = 1; }, 60: () => hitFoe(e[6], 9, 0, 100, 'cut') };
    for (let i = 0; i < 120; i++) { if (at[i]) at[i](); step(F); if (i % 2 === 0) draw(); log.push(JSON.stringify([seed, S.shake, S.stop, S.foes.map(e => [e.kind, e.hp, e.x, e.y, e.face, e.state, e.t, e.drop, e.cd]), S.bits.map(b => [b.x, b.y, b.z, b.c]), S.rings.map(r => [r.x, r.y, r.r, r.t]), S.wrecks.map(w => w.bits.map(p => [p.x, p.y, p.z, p.r]))])); }
    return log;
  };
  for (const [light, list] of [[true, [0, 1, 3, 5, 7]], [false, [0, 1]]]) { let first = null; for (const n of list) { Object.assign(STAGES, { light, arrive: !!(n & 1), foe: !!(n & 2), lane: !!(n & 4) }); const log = play(); first = first || log; const i = log.findIndex((v, i) => v !== first[i]); check(`규칙이 같음 빛 ${light} 조합 ${n}`, i < 0, i); } }
  Object.assign(STAGES, all);
  S.hold = false; Math.random = real;
}
