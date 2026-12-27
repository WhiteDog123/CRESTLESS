import { RGB, add3, at, b, bone3, both, cl, corners, flame, hinge, mix, turner } from './sprite.js';

/* 머리: 앞으로 모이는 쐐기형 얼굴과 옆으로 찢어진 두 눈. eye 눈빛을 그릴 자리.
   burn 부서질 때 함께 그을리는 묶음(0 투구, 1 뿔). 머리 조각 수를 바꿔도 몸의 그을린 자리는 그대로임 */
const HEAD = [
  b('W', 0, -1.4, 5.2, 4.8, 4.6, 4, { tw: 0.6, td: 0.6, burn: 0 }),
  b('W', 0, 1.6, 5.3, 4.6, 2.2, 6, { rx: -104, tw: 0.2, td: 0.3, burn: 0 }), // 이마
  b('D', 0, 1.1, 2.9, 4.6, 3.2, 5.4, { rx: -97, tw: 0.3, td: 0.7 }), // 이마와 턱 사이의 그늘
  ...both(s => [b('C', s * 1.65, 2.6, 3.5, 2.6, 0.9, 1.35, { ry: -s * 18, rz: -s * 50, eye: 1 })]),
  b('W', 0, 1.5, 0.8, 3.8, 1.8, 5.4, { rx: -84, tw: 0.2, td: 0.5, burn: 0 }), // 턱
  ...both(s => [b('B', s * 2.6, -1.4, 3.4, 1, 3, 3.4, { ry: s * 8, burn: 0 })]),
  b('W', 0, -5.4, 7.4, 2.6, 5, 17, { rx: 78, tw: 0.4, td: 0.12, burn: 1 }),
];
export const SLIM = {
  hip: 4.6, th: 18, sh: 20, waist: 4, neck: 19.4, shX: 10.5, shZ: 14.5, ua: 11, fa: 12,
  pelvis: () => [b('D', 0, 0, 1, 8, 6, 5), b('W', 0, 3.4, -1, 1.6, 2, 9, { tw: 4, td: 1.6 }), ...both(s => [b('W', s * 7, -0.5, -2, 2, 4, 11, { tw: 1.3, td: 1.8, ry: -s * 14 })])],
  thigh: s => [b('W', 0, 0, -8, 4.6, 5.4, 17, { tw: 1.25, td: 1.25 }), b('D', 0, -1, -17, 4, 4, 4)],
  headK: 1.5, head: HEAD,
  uarm: s => [b('D', 0, 0, -5, 3.6, 3.6, 10), b('W', s * 1.4, 0, 0, 5.6, 8, 8, { tw: 0.6, td: 0.7 }), b('B', s * 3.2, 0.4, -3.4, 3, 7, 2.4)],
  fin: s => [b('W', s * 2.4, -7, 1.6, 2.8, 6.4, 20, { rx: 96, tw: 0.25, td: 0.12 })],
  farm: s => [b('W', 0, 0, -6, 5.2, 6, 12, { tw: 0.65, td: 0.7 }), b('W', s * 2.4, -2, -3, 1.4, 4, 13, { rx: 10, td: 0.15 }), b('D', 0, 0, -13, 3.2, 3.6, 3.6)],
  shin: s => [b('W', 0, -1, -5, 7, 8, 9, { tw: 0.66, td: 0.7 }), b('W', 0, -1, -14.4, 3.4, 3.8, 10, { tw: 2.06, td: 2.1 }), b('W', 0, 3.4, 0, 4.4, 2.4, 10, { tw: 0.25, td: 0.5 })],
  foot: () => [b('D', 0, 0, 0, 3.4, 3.6, 4), b('W', 0, 2, -2, 5.2, 9, 4, { tw: 0.7, td: 0.6, oy: -1.4 }), b('W', 0, 9.4, -2.7, 4.8, 2.6, 8, { rx: -90, tw: 0.2, td: 0.7 }), b('D', 0, -4, -1.8, 2.6, 4, 4, { td: 0.5 })]
};
export const chest = [b('D', 0, 0, 2, 5.2, 5, 6), b('W', 0, 0.8, 10, 5.6, 5, 11, { tw: 2.8, td: 1.8 }), b('W', 0, 0, 16.6, 15.6, 9, 2.6, { tw: 0.5, td: 0.6 }), b('B', 0, 4, 12, 2, 2.4, 8, { tw: 4, td: 1.8 }), b('D', 0, -5.6, 12, 9, 4, 8)];
export const WING = { R: [132, 94, 56], w: [5, 5, 5], L: [30, 29, 25] };
/* 재장전 동안 총의 양옆에서 부채처럼 펼쳐지는 판. 속의 등 셋은 커서의 세 토막과 함께 하나씩 켜지고, 다 차면 닫힘. at 은 0에서 1, 아니면 null. 그리는 쪽이 정함 */
export const vent = { at: null }; RGB.w = RGB.W; RGB.v = RGB.B; /* 같은 색의 다른 이름: 그을린 자리를 정하는 차례에 들지 않게 */
const vanes = p => { if (p === null) return []; const o = Math.min(1, p / 0.1, (1 - p) / 0.08), e = 1 - (1 - o) ** 3; return [...[1, -1].flatMap(s => [0, 1, 2].map(j => b(j === 1 ? 'v' : 'w', s * (2 + (5.4 - j * 0.8) * e), 4 + j * 6.5, 0.6 + (2 + j * 1.6) * e, 1.6, 5.4, 5 + (5 - j) * e, { ry: s * (78 - 24 * j) * e, tw: 1, td: 1 - 0.4 * e }))), ...[0, 1, 2].map(i => b(p * 3 >= i + 1 ? 'C' : 'N', 0, 4 + i * 6.5, 2.8, 5, 5, 3))]; };
export const split = (a, c) => { const g = 1.1 + 4.4 * a; return [b('D', 0, 17, 0.6 + g, 2.6, 24, 1.8), b('D', 0, 17, 0.6 - g, 2.6, 24, 1.8), b('W', 0, 13, 0.6 + g * 1.25, 3.2, 14, 1.8, { tw: 0.6 }), b('W', 0, 13, 0.6 - g * 1.25, 3.2, 14, 1.8), ...(a > 0.3 ? [b(c > 0.5 ? 'G' : 'C', 0, 7 + 11 * a, 0.6, 1.6 + c, 22 * a, 1.4 + 3 * c)] : [])]; };
export const edge = (P, ghost) => { const L = (22 + 16 * P.blade) * (P.arm ? P.arm[1] : 1); return ghost ? b('Q', 0, 4 + L / 2, 0, 2.6, 1.8, L, { rx: -90, tw: 1 + 2 * P.blade }) : b(P.flash > 0.5 ? 'G' : 'P', 0, 4 + L / 2, 0, 3.2, L, 3.4); };
export function build(P, T, saber, ghosts) {
  const D = SLIM, out = [], put = (f, list, g) => list.forEach(p => out.push({ ...p, f, g })), some = (f, list) => put(f, list.map(p => ({ ...p, n: -1 }))), step = []; /* some: 자세에 따라 있다가 없다가 하는 조각 */
  let plate = [];
  const pel = { o: [0, 0, 0], r: P.pel }, tor = { o: at(pel, [0, 0, D.waist]), r: P.tor }, head = { o: at(tor, [0, 0, D.neck]), r: P.head };
  put(pel, D.pelvis()); put(tor, chest); const hk = D.headK; put(head, D.head.map(p => ({ ...p, x: p.x * hk, y: p.y * hk, z: p.z * hk, w: p.w * hk, d: p.d * hk, h: p.h * hk })));
  const W = WING, gold = P.gold > 0.5, fl = 0.92 + 0.08 * Math.sin(T * 70);
  for (const s of [1, -1]) {
    put({ o: at(tor, [s * D.shX, 0, D.shZ]), r: [0, 0, P.tor[2]] }, D.fin(s).map(p => s > 0 ? { ...p, gone: 1 } : p));
    put({ o: at(tor, [s * 4.4, -6.4, 13]), r: [P.jet[0], -s * 6, P.tor[2] - P.twist] }, [b('B', 0, 0, -4, 6.4, 6.4, 13, { tw: 0.6, td: 0.6 }), b('D', 0, 0, -11.6, 5, 5, 4, { tw: 1.2, td: 1.2 })]);
    if (P.flame > 0.08) some({ o: at(tor, [s * 4.4, -6.4, 13]), r: [P.jet[0], -s * 6, P.tor[2] - P.twist] }, flame(0, 0, -13, 8, 38 * P.flame * fl, gold));
    W.R.forEach((R, i) => {
      const bent = P.style % 2 && P.wear > 1 && s > 0 && !i, stub = P.style % 2 && P.wear > 2 && s < 0 && !i, L = W.L[i] * (1 + 0.12 * P.lock) * (stub ? 0.6 : 1), w = W.w[i], fan = P.fan && P.fan[(s > 0 ? 0 : 3) + i], open = fan ? fan[0] : Math.max(0, P.wing + s * P.bank);
      const roll = mix(mix(10 - i * 3, R, open), -5 + i * 2, P.lock), pitch = mix(P.jet[0] - 5 - i * 5, -18, fan ? Math.min(1, open) : open), o = [s * (5.4 - i * 1.2), -8.4 - i * 1.5, 15.5 - i * 1.5];
      put({ o: at(tor, o), r: [pitch + (bent ? 30 : 0), -s * (roll + (bent ? 26 : 0)), P.tor[2] - P.twist + (fan ? fan[1] : 0)] }, [b('D', 0, 0, 0, 3, 3.4, 3), b(i % 2 ? 'W' : 'B', 0, 0, -L * 0.36, w, 2.4, L * 0.64, { tw: 0.7 }), b(i % 2 ? 'B' : 'W', 0, 0, -L * 0.83, 0.8, 0.8, L * 0.34, { tw: w * 1.25, td: 3, ...(!i ? { gone: s > 0 ? 2 : 3 } : s > 0 && i === 1 ? { gone: 3 } : {}) })]);
    });
  }
  for (const [k, s] of [['R', -1], ['L', 1]]) {
    const q = P[k], fr = (o, [p, r, y]) => ({ o, r: [p, -s * r, y] }), a = k === 'R' && P.arm ? P.arm[0] : 1, long = list => a === 1 ? list : list.map(p => ({ ...p, z: p.z * a, h: p.h * a })); /* 때리는 순간 늘어나는 팔 */
    const ua = fr(at(tor, [s * D.shX, 0, D.shZ]), add3(q.ua, [0, 0, P.tor[2] * 0.4])), fa = fr(at(ua, [0, 0, -D.ua * a]), add3(q.fa, [0, 0, P.tor[2] * 0.2]));
    put(ua, long(D.uarm(s).map((p, i) => s > 0 && i ? { ...p, gone: 2 } : p))); if (s > 0 && P.wear > 1 && P.style % 2) put(ua, [b('K', 1.6, -1.6, -1, 4.4, 3.6, 5, { tw: 0.4, td: 0.5 }), b('C', 1.9, 1, -3, 1, 1, 3.6)]); put(fa, long(D.farm(s)));
    const th = fr(at(pel, [s * D.hip, 0, 0]), q.th), sh = fr(at(th, [0, 0, -D.th]), q.sh), ft = { o: at(sh, [0, 0, -D.sh]), r: q.ft };
    put(th, D.thigh(s), 1); put(sh, D.shin(s), 1); put(ft, D.foot(), 1);
    const c = P.calf;
    put(sh, [...[1, -1].map(e => hinge('W', e * 2.7, -1.6, -2.4, 1.3, 6, 15, 0, -e * (5 + 40 * c), { td: 0.7 })), hinge('B', 0, -4.6, -2, 5, 1.4, 14, -(6 + 48 * c), 0, { tw: 0.6 })]);
    if (c > 0.1) some(sh, [b('D', 0, -3.4, -12, 5, 5, 4), ...flame(0, -3.4, -14, 7, 20 * c * fl, gold)]);
    if (k === 'R') {
      const hand = { o: at(fa, [0, 0, (-D.fa - 1) * a]), r: P.gun };
      if (saber) {
        put(hand, [b('D', 0, 0, 0, 2.6, 8, 2.6), edge(P)]);
        put({ o: at(pel, [-8.4, -4, 1]), r: [-58, 0, 0] }, [b('D', 0, 0, 0, 3, 11, 4), b('W', 0, -9, 0, 2.8, 12, 3.4)]);
      }
      else {
        put(hand, [b('D', 0, 2, 0, 3.4, 12, 5), ...split(cl(P.aim), P.crit).map((p, i) => i > 3 ? { ...p, n: -1 } : p), ...vanes(vent.at).map(p => ({ ...p, n: -1 }))]);
        if (P.shot > 0.5) { const m = 30; some(hand, [b(P.shot > 1.5 ? 'G' : 'C', 0, m, 0.6, 13, 3, 13, { ry: 45 }), b('H', 0, m + 1, 0.6, 7, 3, 7)]); }
      }
      step.push(hand.o);
    } else {
      const g = cl(P.guard);
      const f = { o: at(fa, [s * (3.4 - 7 * g), 3 * g, -7 - 3 * g]), r: [mix(q.fa[0], -4 + (P.tor[0] + 16) * 0.8, g), mix(-s * q.fa[1], 0, g), mix(90, P.tor[2] * 0.6 - 14 + P.sz, g)] };
      const from = out.length;
      put(f, [b('B', 0, 0, 0, 5, 2.6, 8), b('C', 0, 1.4, 0, 2.4, 1, 3), ...(g > 0.06 ? [b(P.win > 1.5 ? 'G' : P.win > 0.5 ? 'I' : 'E', 0, 5, 0, 25 * g, 0.8, 32 * g, { tw: 0.8 }), ...[1, -1].map(e => b('C', e * 11.6 * g, 5.2, 0, 1.6, 1, 32 * g, { ox: -e * 2.4 * g })), ...[1, -1].map(e => b('C', 0, 5.2, e * 16 * g, (e > 0 ? 20 : 25) * g, 1, 1.6))] : [])]);
      plate = out.slice(from).filter(p => 'EIGT'.includes(p.m));
    }
  }
  if (P.wear > 0) {
    const n = P.wear, kind = P.style, pulse = Math.sin(T * 13), rnd = q => { const v = Math.sin(q * 91.7) * 4375.5; return v - Math.floor(v); };
    if (kind === 0 || kind === 3) put(tor, [b('D', -2.4, 5.2, 13, 3.4, 1.2, 6, { ry: 32 }), ...(n > 1 ? [b('D', 2.6, 5.4, 9.5, 5, 1.2, 5, { ry: -24 })] : [])]);
    if (kind % 2 && n > 1) put(tor, [b('C', 0, -10.6, 13, 2, 1.4, 7 + pulse), ...(n > 2 ? [b('C', 0.6, 5.9, 11.4, 3.4, 1.4, 5 + pulse)] : [])]);
    if (kind === 2 && n > 2) {
      const L = 24 + 6 * Math.sin(T * 23) + 3 * Math.sin(T * 41);
      put(head, [1, -1].map(e => bone3('C', [e * 3.4, 3.4, 5.6], [e * 7.5, 3 - L, 13], 4.4)));
    }
    let k = 0, hb = -1;
    const rate = kind === 0 ? [[0, 0.2, 0.42, 0.78], [0, 0.1, 0.4, 0.72]] : kind === 1 ? [[0, 0.22, 0.46, 0.74], [0, 0.1, 0.3, 0.6]] : [[0, 0.3, 0.7, 1], [0, 0.3, 0.7, 1]], glow = [];
    for (const p of out) if (p.m === 'W' || p.m === 'B') {
      if (p.burn !== undefined && hb < 0) { hb = k + 1; k += 2; }
      const q = rnd(p.burn === undefined ? ++k : hb + p.burn);
      if (kind === 3) { const blue = p.m === 'B', bare = (blue ? [0, 0.06, 0.18, 0.4] : [0, 0.07, 0.3, 0.5])[n], burnt = (blue ? [0, 0.14, 0.45, 0.8] : [0, 0.2, 0.66, 0.92])[n]; if (q < bare) { p.m = 'D'; p.w *= 0.55; p.d *= 0.55; } else if (q < burnt) p.m = 'K'; continue; }
      if (q >= rate[p.m === 'B' ? 1 : 0][n]) continue;
      if (kind === 0) p.m = 'K';
      else if (kind === 1) { p.m = 'D'; p.w *= 0.55; p.d *= 0.55; }
      else if (Math.sin(T * (7 + k % 5) + k) > -0.75) glow.push({ ...p, m: 'C', w: p.w * 1.1 + 0.4, d: p.d * 1.1 + 0.4, h: [0, 1.6, 2.2, 2.8][n], tw: 1, td: 1, ox: 0, oy: 0, ry: p.ry + (k % 2 ? 24 : -20), g: 0, w0: 0 });
    }
    out.push(...glow);
    if (kind % 2) for (let i = out.length; i--; ) if (out[i].gone <= n) out.splice(i, 1);
  }
  if (ghosts) for (const G of ghosts) put({ o: G.o, r: G.r }, [edge(P, true)]);
  let n = 0; for (const p of out) if (p.n !== -1) p.n = n++; /* 조각의 번호: 자세가 바뀌어도 그대로. 긁힌 자리를 정함(life.js) */
  const spun = turner(0, P.roll, 0);
  let low = 1e9;
  for (const p of out) if (p.g) for (const v of corners(p)) low = Math.min(low, spun(v)[2]);
  const up = mix(-low, P.hip, P.steady) + P.lift;
  const fin = q => { const v = spun(q); const y = v[1] + P.push; return [v[0], P.tail && y < 0 ? y * (1 + P.tail) : y, v[2] + up]; };
  return { parts: out.map(p => ({ ...p, fin })), hand: step[0], shield: plate.map(p => ({ ...p, fin })) };
}
/* 두 발목 가운데의 자리 [옆, 앞] */
export function feetOf(P) {
  const D = SLIM, pel = { o: [0, 0, 0], r: P.pel }, spun = turner(0, P.roll, 0), all = [['R', -1], ['L', 1]].map(([k, s]) => { const q = P[k], th = { o: at(pel, [s * D.hip, 0, 0]), r: [q.th[0], -s * q.th[1], q.th[2]] }, sh = { o: at(th, [0, 0, -D.th]), r: [q.sh[0], -s * q.sh[1], q.sh[2]] }; return spun(at(sh, [0, 0, -D.sh])); });
  return [(all[0][0] + all[1][0]) / 2, (all[0][1] + all[1][1]) / 2 + P.push];
}
export function handOf(P) {
  const D = SLIM, pel = { o: [0, 0, 0], r: P.pel }, tor = { o: at(pel, [0, 0, D.waist]), r: P.tor }, j = (o, [p, r, y]) => ({ o, r: [p, r, y] }), a = P.arm ? P.arm[0] : 1;
  const ua = j(at(tor, [-D.shX, 0, D.shZ]), add3(P.R.ua, [0, 0, P.tor[2] * 0.4])), fa = j(at(ua, [0, 0, -D.ua * a]), add3(P.R.fa, [0, 0, P.tor[2] * 0.2]));
  return at(fa, [0, 0, (-D.fa - 1) * a]);
}
