// 비주얼만 보는 화면. 적은 가만히 서 있고, 단추로 효과를 하나씩 봅니다. 규칙과 피해는 신경 쓰지 않아도 됩니다.
const dummy = (G, kind, dx) => { G.spawn(kind); const e = G.S.foes.at(-1); Object.assign(e, { x: G.S.x + dx, y: G.S.y, drop: 0, face: Math.PI }); return e; };
const kill = (G, type) => { G.S.foes = []; for (const [k, dx] of [['shoot', 90], ['charge', 160]]) G.hitFoe(dummy(G, k, dx), 99, 0, 0, type); };
export default {
  off: { steps: ['waves', 'turns'] },   // 웨이브와 공격 차례를 끔
  hide: { screen: ['hud', 'arrows'] },  // 화면에서 뺄 층
  start(G) { dummy(G, 'shoot', 110); dummy(G, 'charge', 190); },
  frame(G) { G.S.hp = 100; for (const e of G.S.foes) { e.hp = G.KIND[e.kind].hp; if (e.kind !== 'boss') e.cd = 9; } },
  buttons: [
    ['적 다시 세우기', G => { G.restart(); G.scene.start(G); }],
    ['절단으로 파괴', G => kill(G, 'cut')],
    ['총탄으로 파괴', G => kill(G, 'bullet')],
    ['충격으로 파괴', G => kill(G, 'impact')],
  ],
};
