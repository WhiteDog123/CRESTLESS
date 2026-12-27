// 그리기와 규칙이 한 프레임에 쓰는 시간. 같은 상황을 되풀이하도록 무작위 수를 고정함. 다른 검사와 함께 돌리지 말 것
//   node tools/test.mjs _perf
import { kit, F } from './_kit.js';
export default async function (G) {
  const { S, note, draw, step, LAYERS } = G, { run, boss } = kit(G);
  let seed = 1; Math.random = () => { seed = seed * 16807 % 2147483647; return (seed & 0xfffff) / 0x100000; };
  const mid = a => a.sort((x, y) => x - y)[a.length >> 1], tail = a => a[Math.floor(a.length * 0.95)], took = {}, wrap = (o, k, n) => { const f = o[k]; o[k] = function () { const a = performance.now(), r = f.apply(this, arguments); took[n] = (took[n] || 0) + performance.now() - a; return r; }; };
  G.S.on = true; wrap(G.Hero, 'render', '기사'); for (const k in G.FOES) wrap(G.FOES[k], 'show', '적과 보스'); for (const q in LAYERS) for (const k in LAYERS[q]) wrap(LAYERS[q], k, q + '.' + k);
  const out = [];
  for (const sharp of [false, true]) {
    G.STAGES.sharp = sharp;
    for (const [name, set, live] of [
      ['서 있기', () => { G.restart(0); S.hold = true; run(1); }], ['달리기', () => { G.restart(0); S.hold = true; run(1); S.keys.add('KeyD'); }, () => { if (S.x > 1700) S.x = 400; }],
      ['적 8대', () => { S.hold = false; G.restart(3); run(9, () => { S.hp = 100; }); }], ['보스', () => boss(1)], ['흉폭화', () => boss(2)],
    ]) {
      seed = 7; S.keys.clear(); set(); for (let i = 0; i < 20; i++) { step(F); draw(); } for (const k in took) delete took[k];
      const A = [], B = []; for (let i = 0; i < 150; i++) { S.hp = 100; if (live) live(); let a = performance.now(); step(F); B.push(performance.now() - a); a = performance.now(); draw(); A.push(performance.now() - a); if (i % 10 === 0) await new Promise(r => setTimeout(r)); }
      const parts = Object.fromEntries(Object.entries(took).map(([k, v]) => [k, +(v / 150).toFixed(2)]).filter(v => v[1] >= 0.2).sort((a, b) => b[1] - a[1]));
      out.push({ name, sharp, draw: +mid(A).toFixed(2), worst: +tail(A).toFixed(2), step: +mid(B).toFixed(3), parts });
    }
  }
  S.hold = false; for (const o of out) note(JSON.stringify(o));
}
