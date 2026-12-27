// scene: boss
// 프로토타입이 열리고, 단추를 모두 눌러도 문제없이 도는지
export default function (G) {
  const { S, check, step, draw } = G; draw(); for (let i = 0; i < 90; i++) step(1 / 60); draw();
  const all = [...document.querySelectorAll('#buttons button')]; check('단추가 있음', all.length > 0);
  for (const b of all) { b.click(); S.on = false; for (let i = 0; i < 60; i++) { step(1 / 60); if (i % 10 === 0) draw(); } }
  check('적이 있거나 등장 중', S.foes.length === 1 && S.foes[0].kind === 'boss');
  const canvas = document.getElementById('cv'); check('안내에 틀린 곳이 없음', document.getElementById('bad').hidden);
}
