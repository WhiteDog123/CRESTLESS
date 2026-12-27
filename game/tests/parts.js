// scene: _parts
// 새 적 넣기, 값 덮어쓰기, 규칙 끄기, 층 빼기와 바꾸기, 웨이브 바꾸기
export default function (G) {
  const { S, KIND, P, STEPS, LAYERS, check, step, draw, hitFoe } = G, F = 1 / 60, seen = new Set(), D = window.GAME.dev;
  check('데이터 검사에 걸리지 않음', document.getElementById('bad').hidden, document.getElementById('bad').textContent);
  check('값 덮어쓰기', KIND.boss.hp === 60 && KIND.boss.stun === 2.5 && P.speed === 300, `${KIND.boss.hp} ${P.speed}`);
  check('웨이브 바꾸기', G.WAVES.length === 2); check('규칙 끄기', !STEPS.wear); check('층 빼기', !LAYERS.screen.cursor && !LAYERS.depth.grass);
  for (let i = 0; i < 60 * 25 && !S.wave; i++) { S.hp = 100; step(F); for (const e of S.foes) { seen.add(e.kind); if (i % 40 === 0 && !(e.drop > 0)) hitFoe(e, 3, 0, 100, ['cut', 'bullet', 'impact'][i % 3]); } if (i % 6 === 0) draw(); }
  check('새 적이 나와 싸우고 부서짐', seen.has('heavy') && seen.has('shoot') && S.wave === 1, [...seen].join());
  check('층 바꾸기, 시작 상태, 매 프레임', D.hudDrawn && D.started && D.frames > 100);
}
