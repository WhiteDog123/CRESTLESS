// 래밍하며 쏘고 베기(ram 단계): 켜고 꺼도 맞는 때, 피해, 난수가 같은지, 막거나 맞을 때는 본래 자세인지, 불빛이 준비된 동안만 금색인지
import { lunge, ram } from '../src/art/ram.js';
import { lamps } from '../src/view/lamps.js';
import { blind, kit } from './_kit.js';
export default function (G) { blind(G); /* 화면은 보지 않음 */
  const { S, STAGES, Hero, step, draw, check, note } = G, { calm } = kit(G), real = Math.random, F = 1 / 60; for (const k in STAGES) STAGES[k] = !['sharp', 'depth'].includes(k);
  let SPOT = null, clear = 0; for (let y = 500; y < G.MH - 400; y += 40) for (let x = 200; x < 700; x += 60) { let m = 9e9; for (const d of [-100, -50, 0, 40]) m = Math.min(m, G.ray(x, y + d, 1, 0, 1500).t); if (m > clear) { clear = m; SPOT = [x, y]; } }
  /* 오른쪽으로 달리다 준비된 뒤 옆의 적을 세 번 공격. far 적까지의 거리 */
  const go = (weapon, far, on) => {
    let seed = 1, rolls = 0; Math.random = () => { rolls++; seed = seed * 16807 % 2147483647; return (seed & 0xfffff) / 0x100000; };
    STAGES.ram = on; calm({ hold: true, foes: [], x: SPOT[0], y: SPOT[1], weapon, ammo: 3, reload: 0, stam: 100, vx: 0, vy: 0, run: 0, way: 0, boost: false, pow: 0, dashCd: 0, slide: 0, swing: null }); S.t = 100; S.fireA = S.parryA = S.shoveA = S.healA = -9; Hero.A.k = ''; Hero.A.cur = null; S.keys.clear(); S.keys.add('KeyD'); S.keys.add('Space'); G.dash();
    const log = [], gold = []; let e = null, hits = 0, ready = 0;
    for (let i = 1; i <= 170; i++) {
      S.stam = 100; if (i === 72) { G.spawn('shoot'); e = S.foes[S.foes.length - 1]; Object.assign(e, { drop: 0, hp: 900, cd: 99, t: 99 }); }
      if (e) { e.x = S.x + far; e.y = S.y - 75; e.vx = e.vy = 0; } S.mx = S.x + (e ? far : 150) - S.cx; S.my = (S.y - (e ? 75 : 0)) * 0.6 - S.cy - 20; if (i === 90 || i === 112 || i === 134) S.lmb = 0.05; if (i === 158) S.keys.clear();
      const hp = e && e.hp; step(F); log.push([...[S.x, S.y, S.vx, S.vy].map(v => v.toFixed(4)), S.hp, S.boost, S.ammo, e && e.hp, rolls].join()); if (i % 2 === 0) { draw(); const o = lamps.find(q => q.own === S); gold.push([ram.ready, o && o.c[0] > o.c[2]]); } if (e && e.hp < hp) hits++; if (ram.ready) ready++;
    }
    S.keys.clear(); return { log, gold, hits, ready };
  };
  for (const [w, far, name] of [[1, 260, '가까이 쏘기'], [1, 420, '멀리 쏘기'], [2, 70, '베기']]) {
    const a = go(w, far, false), b = go(w, far, true), i = a.log.findIndex((v, k) => v !== b.log[k]);
    check(name + ': 규칙과 난수를 쓴 수가 같음', i < 0, [i, a.log[i], b.log[i]]); check(name + ': 준비된 채 맞힘', b.hits > 0 && b.ready > 50, [b.hits, b.ready]);
    check(name + ': 불빛은 준비된 동안만 금색', b.gold.every(([r, c]) => r || !c) && b.gold.some(([r, c]) => r && c) && a.gold.every(([, c]) => !c)); note(`${name}: ${b.hits}번 맞힘`);
  }
  /* 급한 동작에서는 어깨 자세가 물러남 */
  const P = Hero.A.cur; Object.assign(ram, { ready: true, since: S.t - 0.3 }); S.swing = null;
  for (const k of ['guard', 'hurt', 'dash', 'parry100', 'shove100', 's2']) check(k + ': 본래 자세', lunge(S, P, k) === null); for (const k of ['ram', 'ramaim', 'ramshot100', 's0', 's1']) check(k + ': 어깨를 앞세움', !!lunge(S, P, k)); ram.ready = false;
  for (const k in STAGES) STAGES[k] = true; Math.random = real;
}
