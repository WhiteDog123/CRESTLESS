// 풀의 물결: 화면이 느려지거나 프레임이 들쭉날쭉해도 값이 커지지 않는지. 커지면 풀밭에 격자무늬가 남음
import { ripple } from '../src/fx/ground.js';
import { kit, F } from './_kit.js';
export default function (G) {
  const { S, STAGES, MW, MH, step, check } = G, { calm, key } = kit(G); STAGES.boost = true;
  /* 풀이 눕는 정도의 가장 큰 값. 숫자가 아니면 Infinity */
  const most = () => { let m = 0; for (let y = 100; y < MH - 40; y += 8) for (let x = 40; x < MW - 40; x += 8) { const r = ripple({ x, y }); if (r) m = Math.max(m, Number.isFinite(r[0]) ? Math.abs(r[0]) : Infinity); } return m; };
  /* 부스트로 2초 달리고 2초 쉼. pace(몇 번째, 시간)는 그 프레임의 길이 */
  const ride = pace => {
    calm(); S.hold = true; S.foes = []; S.x = 780; S.y = 1700; key('KeyD'); key('Space'); let t = 0, i = 0, top = 0; const go = end => { while (t < end) { const dt = pace(i++, t); t += dt; S.inv = 9; S.stam = 100; step(dt); if (i % 20 === 0) top = Math.max(top, most()); } };
    go(2); S.keys.clear(); go(4); return [Math.max(top, most()), most()];
  };
  const [top, rest] = ride(() => F); check('1초 60번에서 물결이 생기고 가라앉음', top > 5 && top < 60 && rest < top / 2, [top, rest].join());
  for (const [name, pace] of [['45번', () => 1 / 45], ['40번', () => 1 / 40], ['31번', () => 1 / 31], ['가장 느릴 때', () => 0.033], ['144번', () => 1 / 144], ['두 번에 한 번 느림', i => i % 2 ? F : 0.033], ['열두 번에 한 번 느림', i => i % 12 ? F : 0.033], ['잠깐 느려졌다가 돌아옴', (i, t) => t > 1 && t < 1.33 ? 0.033 : F], ['멈춘 프레임과 아주 긴 프레임', i => i % 30 === 9 ? 0 : i % 30 === 19 ? 0.5 : F]]) {
    const [a, b] = ride(pace); check('물결 값이 커지지 않음: ' + name, a > 5 && a < top * 1.6 && b < top / 2, `${a}, 쉰 뒤 ${b}, 60번은 ${top}, ${rest}`);
  }
  S.hold = false; S.keys.clear();
}
