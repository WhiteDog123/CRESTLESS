// 그래픽 장치를 쓰는 브라우저에서 한 프레임의 시간(js 계산, frame 화면이 실제로 바뀌는 간격). 혼자 돌릴 것
//   GPU=1 node tools/test.mjs _live
import { kit, F } from './_kit.js';
export default async function (G) {
  const frames = 90, { S, note, draw, step, STAGES } = G, { run, boss } = kit(G), old = Math.random; let seed = 1; Math.random = () => { seed = seed * 16807 % 2147483647; return (seed & 0xfffff) / 0x100000; };
  S.on = true; const next = () => new Promise(requestAnimationFrame), out = {};
  for (const [name, set, live] of [
    ['서 있기', () => { G.restart(0); S.hold = true; run(1); }], ['달리기', () => { G.restart(0); S.hold = true; run(1); S.keys.add('KeyD'); }, () => { if (S.x > 1700) S.x = 400; }],
    ['적 8대', () => { S.hold = false; G.restart(3); run(9, () => { S.hp = 100; }); }], ['보스', () => boss(1)], ['흉폭화', () => boss(2)],
  ]) {
    seed = 7; S.keys.clear(); set(); for (let i = 0; i < 15; i++) { step(F); draw(); await next(); }
    const a = [], gaps = []; let last = await next(); for (let i = 0; i < frames; i++) { S.hp = 100; if (live) live(); const t = performance.now(); step(F); draw(); a.push(performance.now() - t); const n = await next(); gaps.push(n - last); last = n; }
    const by = (v, q) => +v.slice().sort((x, y) => x - y)[Math.floor(v.length * q)].toFixed(1); out[name] = { js: by(a, 0.5), js95: by(a, 0.95), frame: by(gaps, 0.5), frame95: by(gaps, 0.95) }; note(name + ' ' + JSON.stringify(out[name]));
  }
  Math.random = old;
}
