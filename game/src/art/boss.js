import { at, b, deg, rad, spin } from './sprite.js';
import { PI, bone, cos, oct, put, sin } from './shapes.js';

/* 기마창 보스: 22번 '나'의 몸과 세 조각 회전 창. style 돌진할 때 갑옷의 V (0 위에서 본 V, 1 앞에서 본 V, 2 둘 다)
   hub 상처가 붙는 묶음(art/wounds.js). 따로 움직이는 창과 옆 갑옷에만 적음
   shut 돌진 자세, drill 창의 회전, open 뒷바퀴로 일어서 두 조각은 팔, 한 조각은 머리 뿔이 됨 */
export function boss(style, o) {
  const open = o.open || 0, shut = (o.shut || 0) * (1 - open), br = false, bare = o.bare, /* bare 장갑이 모두 떨어진 모습 */ S2 = [1, -1], P0 = [0, -40, 36], rise = 50 * open;
  const F = (x, y, z, rx = 0, ry = 0, rz = 0) => ({ o: [x, y, z], r: [rx, ry, rz] }), glow = o.on ? 'J' : 'N', hot = o.on > 1 ? 'H' : 'N', m3 = (a, c, d) => a + (c - a) * shut + (d - a) * open, go = (a, c) => a + (c - a) * open;
  const all = v => { const t = (o.tip || 0) + (o.bank || 0), q = spin(v, 0, t, 0); return [q[0], q[1], q[2] + 20 * Math.abs(sin(rad(t))) + (o.hop || 0)]; };
  const turn = lean => p => { const q = spin(p.map((t, i) => t - P0[i]), lean, 0, 0); return all(q.map((t, i) => t + P0[i])); }, up = turn(rise), fin = turn((o.lean || 0) + rise);
  const rim = (R, w) => [...oct('N', 0, 0, 0, R, w, 1), ...oct('O', 0, 0, 0, R * 0.56, w + 2, 1), ...[0, 60, 120].map(a => b('N', 0, 0, 0, w + 3, R * 0.98, 4.5, { rx: a })), b(glow, 0, 0, 0, w + 5, R * 0.26, R * 0.26), ...Array.from({ length: 10 }, (_, k) => { const a = k * PI / 5; return b('S', 0, cos(a) * (R - 0.4), sin(a) * (R - 0.4), w - 3, 6, 4.5, { rx: deg(a) - 90 }); })];
  const core = r => [b('N', 0, 0, 0, r * 2.5, 9, r * 2.5), b(o.on ? 'J' : 'N', 0, 3, 0, r * 1.8, 9, r * 1.8, { ry: 45 }), b(o.on ? 'H' : 'N', 0, 5, 0, r, 9, r, { ry: 45 })];
  const out = [...put(rim(36, 24), { o: P0, r: [o.roll, 0, 0] }, all), ...put(rim(31, 18), { o: [0, 40, 31], r: [o.roll - (o.paw || 0), 0, 0] }, up),
    ...put([b('N', 0, 0, 48, 20, 84, 16), b('O', 0, -14, 68, 32, 54, 20, { tw: 0.55, td: 0.7, core: true }), b('N', 0, -10, 79, 10, 36, 5), b('J', 0, -10, 80.4, 4, 26, 4), bone('O', [0, -30, 70], [0, -72, 96], 19, 0.35, 13), bone('N', [0, 28, 62], [0, 50, 62], 21, 0.95),
      ...S2.flatMap(s => [bone('N', [s * 13, 40, 31], [s * 12, 24, 62], 7), bone('N', [s * 15, -40, 36], [s * 12, -14, 60], 8), bone('O', [s * 9, 34, 74], [s * 23, 14, 100], 9, 0.7), bone('O', [s * 22.6, 15, 99], [s * 25, -14, 114], 6.5, 0.1), bone('N', [s * 14, -20, 52], [s * 19, -76, 58], 7, 1.2), b(o.on > 1 ? 'H' : 'J', s * 19, -77, 58, 5, 3, 5)])], F(0, 0, 0), fin),
    ...put([b('N', 0, 0.6, 0, 19, 4, 19), b(glow, 0, 1.8, 0, 13, 4, 13), ...(o.on ? [b(hot, 0, 2.6, 0, o.on > 1 ? 8 : 5.2, 4, o.on > 1 ? 8 : 5.2)] : [])], F(0, 40, 80, 34), fin),
    ...put(core(8 + open * 4), F(0, 50, 62, 0, (o.drill || 0) * (1 - open), 0), fin)];
  const from = out.length, wreck = o.rage, wheels = 2 * rim(1, 1).length; out.forEach((p, i) => { p.tag = i < wheels ? 'w' : 'b'; });
  /* 창: 세 조각이 맞물려 돎 */
  const spinA = (o.drill || 0) * (1 - open), L = 126;
  /* 팔은 먼저 비튼 다음 앞으로 눕혀야 두 창끝이 엇갈리지 않음 */
  const armF = s => F(s * open * 33, go(50, 46), go(62, 64), -rise * 0.96, 0, -s * open * 2.5);
  [0, 1, -1].forEach(s => {
    const cut = br && s > 0, e = cut ? 0.36 : 1, arm = s && open > 0.15;
    out.push(...put([bone('O', [0, 0, 7], [0, L * e, 7 - 5.5 * e], 17, cut ? 0.72 : 0.08, 9), bone('N', [0, 1, 3], [0, (L - 16) * e, 3 - 2.5 * e], 12, cut ? 0.8 : 0.13, 6), ...(open > 0.15 ? [bone('J', [0, 8, -0.6], [0, 78 * e, -1], 5, 0.3, 2.4)] : []),
      ...(cut ? [bone('J', [0, L * e - 1, 5], [1, L * e + 8, 5], 9, 0.3)] : [30, 54, 78].map((y, i) => b(bare ? 'J' : 'N', 0, y, 9 - i * 1.7, 14.5 - i * 3, 4, 5))), ...(arm ? [b('N', 0, 0, -3, 13, 24, 14), b('N', 0, 20, -8, 9, 28, 9), b(o.fire === s ? 'H' : 'J', 0, 35, -8, 6.5, 4, 6.5)] : [])],
      s ? F(0, 0, 0, (o.jaw || 0) + (wreck && s > 0 ? 13 + 4 * o.wob : 0), s * go(120, 72) + spinA, 0) : F(0, go(50, 30), go(62, 84), open * 34 + (o.jaw || 0), spinA, 0), s ? p => fin(at(armF(s), p)) : fin).map(p => ({ ...p, hub: 'arm' + s })));
    if (arm) out.push(...put([bone('N', [s * 8, 34, 64], [s * 32, 44, 64], 12, 0.9)], F(0, 0, 0), fin));
    if (!bare) out.push(...put([b('O', 0, -4, 17, 25, 24, 5, { rx: -24, td: 0.7, tw: 0.7 }), b('N', 0, -5, 15, 27, 26, 4, { rx: -24, td: 0.7 })], F(0, 50, 62, 6 + open * 50, s * 120 + 60 + spinA, 0), fin));
  });
  /* 옆 갑옷: 돌진할 때 V자로 꺾이고, 일어서면 겹친 장이 미끄러져 나와 등 뒤의 날개가 됨 */
  if (bare) {
    const side = S2.flatMap(s => [b('N', s * 15, -10, 62, 5, 46, 16), b('J', s * 17.6, -10, 64, 1.6, 34, 3.5), b('J', s * 17.6, -10, 57, 1.6, 34, 2.5)]);
    if (!o.rage) out.push(...put(side, F(0, 0, 0), fin));
    out.forEach(p => { p.tag = p.tag || 'l'; });
    if (wreck) { /* 망가지며 폭주하는 기계: 왼뿔이 부러지고, 장갑 조각과 전선이 매달려 흔들리고, 뼈대가 벌어짐 */
      const gone = out.filter((p, i) => i >= wheels && i < from && p.m === 'O' && p.x < -12 && p.z > 84); for (const p of gone) out.splice(out.indexOf(p), 1);
      const w = o.wob, sw = 24 * w;
      out.push(...put([b('N', 18, -10, 60, 5, 46, 14, { ry: 16 }), b('J', 21, -10, 62, 2, 30, 6, { ry: 16 }), b('N', -21, -4, 64, 5, 40, 12, { ry: -30, rz: 9 }), b('J', -14, -8, 62, 8, 26, 8), b('H', -14, -8, 62, 9, 12, 5), bone('J', [-9, 34, 76], [-13, 29, 82], 7, 0.6)], F(0, 0, 0), fin),
        ...put([b('O', 0, 0, -14, 4, 22, 28, { tw: 0.8, rx: 9 })], F(21, 16, 70, sw, -14, 8), fin), ...put([b('O', 0, 0, -11, 4, 18, 22, { tw: 0.7 })], F(-23, -26, 62, -sw * 1.3, 24, 0), fin),
        ...[[14, -38, 60, 30], [-15, 14, 56, 26], [-10, -44, 62, 34]].flatMap(([x, y, z, L], i) => put([bone('N', [0, 0, 0], [0, 0, -L * 0.6], 3), bone('N', [0, 0, -L * 0.6], [4, -6, -L], 3), b('H', 4, -6, -L, 4, 4, 4)], F(x, y, z, sw * (1.2 + i * 0.3), 10 * i - 10, 0), fin)));
    }
    if (o.rage) { /* 망가진 몸에 열을 입힘. lvl 0 식어서 검음, 1 틈만 벌겋게, 2 속이 끓음, 3 하얗게 달아오름 */
      const Y = o.beat > 0.5 ? 'U' : 'Y', B = [{ O: 'Z', J: 'N', H: 'N' }, { O: 'Z', J: 'Y', H: 'J' }, { O: 'Z', N: Y, J: 'H' }, { O: Y, N: 'U', J: 'H' }], L = [{ O: 'Z', J: 'N' }, { O: 'Z', J: 'U' }, { O: 'Z', N: 'U', J: 'H' }, { O: 'U', N: 'J', J: 'H' }], C = ['Z', 'Y', Y, 'U'];
      for (const p of out) {
        p.old = p.m; const v = o.heat > 0.8 ? 3 : o.heat > 0.4 ? 2 : o.heat > 0.12 ? 1 : 0;
        p.m = (p.tag === 'w' ? { O: C[v] } : (p.tag === 'l' ? L : B)[v])[p.m] || p.m;
      }
      /* 식었을 때: 검은 몸에 잔불만 남음 */
      if (o.heat <= 0.12) {
        const E = o.beat > 0.5 ? 'i' : 'e';
        for (const p of out) { const m = p.old; p.m = { O: 'Z', J: E, H: 'i' }[m] || m; }
        out.push(...put(S2.flatMap(s => [bone(E, [s * 10, -30, 76], [s * 13, 4, 66], 3.4), bone(E, [s * 13, 4, 66], [s * 9, 30, 74], 3), bone(E, [s * 14.6, 36, 38], [s * 13.6, 26, 56], 3)]), F(0, 0, 0), fin));
      }
    }
    return out;
  }
  const V = [{ x: 17, ry: 10, rz: 46, z: 66 }, { x: 11, ry: 138, rz: 6, z: 72 }, { x: 13, ry: 104, rz: 40, z: 74 }][style];
  for (const s of S2) for (let k = 0; k < 2; k++) for (let f = 0; f < 2; f++) {
    if (br && s > 0 && k === 0 && f === 1) continue;
    const i = k * 2 + f, H = 36 - k * 5 + open * (30 - i * 5), w = 30 - f * 5 - open * 7;
    out.push(...put([b(br && i === 2 ? 'K' : 'O', s * (3 - f * 2.4), 0, -H / 2 + 7, 5.5, w, H, { td: 0.75 + open * 0.35, tw: 0.85, rx: 12 * (1 - open) }), b('N', s * (1 - f * 2.4), 0, -H / 2 + 7, 4.4, w + 3, H + 3, { td: 0.75 + open * 0.35, rx: 12 * (1 - open) }), ...(open > 0.2 ? [b('J', -s * 2.4, 0, -H * 0.4, 2.4, 4, H * 0.6)] : [])],
      F(s * m3(15, V.x + k * 3, 11), m3(6 - k * 21, 8 - k * 24, 10 - i * 10), m3(66, V.z - k * 3, 74 - i * 3), m3(0, 0, -18), -s * m3(14, V.ry - (style ? k * 16 : 0), 142 - i * 27), s * m3(-5 + k * 9, V.rz - k * 4, -8)), fin).map(p => ({ ...p, hub: `wing${s}${i}` })));
  }
  return out;
}
