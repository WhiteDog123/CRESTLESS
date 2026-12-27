// 오래 돌려도 멈추거나 바위에 끼거나 숫자가 깨지지 않는지, 그리는 데 얼마나 걸리는지
import { kit, F } from './_kit.js';
export default function (G) {
  const { S, Ruin, check, note, draw, step } = G, { run, boss } = kit(G);
  let stuck = 0, nan = 0, rock = 0;
  for (let k = 0; k < 8; k++) { const e = boss(k % 2 + 1); let was = '', since = S.t; S.x = 80 + Math.random() * 1880; S.y = 140 + Math.random() * 1780; run(25, () => { if (Math.random() < 0.03) { S.keys.clear(); for (const c of ['KeyW', 'KeyA', 'KeyS', 'KeyD']) if (Math.random() < 0.45) S.keys.add(c); } S.hp = 100; const q = e.state + e.n; if (q !== was) { was = q; since = S.t; } if (S.t - since > 5) stuck++; if (!Number.isFinite(e.x + e.y + e.face + S.x + S.y)) nan++; if (e.state !== 'rush' && Math.min(...Ruin.rocks.map(r => Ruin.gap(r, e.x, e.y))) < 20) rock++; }); }
  check('보스가 멈추지 않음', !stuck, stuck); check('숫자가 깨지지 않음', !nan, nan); check('바위에 끼지 않음', !rock, rock);
  S.keys.clear(); G.STAGES.sharp = false; /* 40ms 는 그래픽 장치 없이 680×400으로 그릴 때의 기준. 선명한 화면은 넓이가 네 배라 견줄 수 없음 */
  const time = (name, set) => { set(); let s = 0, m = 0; for (let i = 0; i < 40; i++) { S.hp = 100; step(F); const a = performance.now(); draw(); const d = performance.now() - a; s += d; m = Math.max(m, d); } note(`그리기 ${name}: 평균 ${(s / 40).toFixed(1)}ms, 최대 ${m.toFixed(0)}ms`); check(`그리기 ${name} 평균 40ms 이하`, s / 40 < 40); };
  time('보스', () => boss(1)); time('흉폭화', () => boss(2)); time('적 8대', () => { G.restart(3); run(9, () => { S.hp = 100; }); });
}
