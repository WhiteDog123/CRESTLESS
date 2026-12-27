// 전투를 자동으로 싸우며 어떤 소리가 언제 났는지 적음. 섞인 크기를 재는 tools/mix.py 가 씀
import { F } from './_kit.js';
import { fighter, fixed } from './_fight.js';
export default function (G) {
  const { S, Sound, step, note } = G, hand = fighter(G), back = fixed(), out = {};
  for (const [name, from, sec] of [['wave1', 0, 24], ['wave3', 2, 40], ['wave4', 3, 45], ['boss', 4, 60]]) {
    G.restart(from); S.keys.clear(); S.on = true; Sound.log.length = 0; const ev = [], lp = []; hand.begin();
    for (let i = 0; i < sec / F; i++) {
      const T = i * F; hand.move(i, T);
      step(F); const n = Sound.log.length; Sound.frame(F); for (const v of Sound.log.slice(n)) { v.T = T; ev.push(v); } for (const v of Sound.log) if (v.cut !== undefined && v.cutT === undefined) v.cutT = T;
      if (i % 6 === 0) for (const [id, v] of Sound.loops) lp.push([+T.toFixed(2), id.slice(0, -1), v.db || 0, +id.slice(-1)]);
    }
    hand.end();
    out[name] = { sec, ev: ev.map(v => ({ id: v.id, T: +v.T.toFixed(3), at: v.at, off: v.off, end: v.end, db: v.db, far: +v.far.toFixed(1), take: v.take, cut: v.cutT })), lp };
  }
  back(); note('MIX' + JSON.stringify(out));
}
