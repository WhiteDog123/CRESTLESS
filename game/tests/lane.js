// 돌격기와 보스의 돌진 예고, 적의 밝기(lane, foe): 겨누거나 돌진하다 부서질 때까지 규칙과 난수가 그대로이고, 1초에 몇 번 그리든 같은 때에 돌진하며 땅을 파는 양이 비슷한지
import { load } from '../src/fx/ground.js';
import { blind, kit } from './_kit.js';
export default function (G) {
  const { S, STAGES, step, draw, check, note } = G, { calm } = kit(G), real = Math.random; let seed = 1; Math.random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  /* 돌격기 셋(하나는 부서지기 직전, 하나는 겨누다 맞아 넘어짐)과 포탑 하나. 저마다 다르게 부서짐 */
  const play = (dt, o = {}) => {
    seed = 77; calm({ inv: 99 }); S.hold = true; S.foes = []; G.S.t = 50; const log = []; let rush = 0, dug = 0;
    const foe = (kind, x, y, q) => { G.spawn(kind); const e = S.foes.at(-1); Object.assign(e, { x: S.x + x, y: S.y + y, drop: 0, face: Math.atan2(-y, -x), cd: 99 }, q); return e; }, wind = { state: 'wind', t: 0.6 };
    const a = foe('charge', 210, 20, wind); if (!o.one) { foe('charge', -190, 60, { ...wind, hp: 1 }); foe('charge', 40, -200, wind); foe('shoot', -200, -90, { state: 'wind', t: 0.45 }); }
    const all = [...S.foes];
    for (let i = 0; i < (o.one ? 0.7 : 2.4) / dt; i++) {
      if (!o.one && i === Math.round(0.3 / dt)) S.foes[2].stun = 0.8; if (!o.one) for (const [at, n, how] of [[0.45, 3, 'cut'], [0.5, 1, 'bullet'], [0.75, 0, 'impact'], [1.1, 2, 'bullet']]) if (i === Math.round(at / dt)) { all[n].hp = 1; G.hitFoe(all[n], 9, 0, 100, how); } step(dt); if (i % 4 === 0) draw(); if (!rush && a.state === 'rush') { rush = (i + 1) * dt; dug = load('lane')[0]; }
      if (!o.one) log.push(JSON.stringify([seed, S.foes.map(e => [e.kind, e.x, e.y, e.face, e.state, e.t, e.stun]), S.bits.map(b => [b.x, b.y, b.z, b.c]), S.wrecks.map(w => w.bits.map(p => [p.x, p.y, p.z, p.r])), S.shots.length]));
    }
    return { log, rush, dug };
  };
  let first = null; for (const [foe, lane] of [[false, false], [true, false], [false, true], [true, true]]) { STAGES.foe = foe; STAGES.lane = lane; const { log } = blind(G, () => play(1 / 60)); first = first || log; const i = log.findIndex((v, i) => v !== first[i]); check(`규칙이 같음 foe ${foe} lane ${lane}`, i < 0, i); }
  const six = n => { let r, dug = 0; for (let i = 0; i < 6; i++) { r = blind(G, () => play(1 / n, { one: true })); dug += r.dug; } return { rush: r.rush, dug }; }, base = six(60); /* 튄 흙이 땅에 닿은 것도 세므로 여섯 번을 더함 */ check('땅을 팜', base.dug >= 40, base.dug);
  for (const n of [31, 144, 165]) { const r = six(n); note(`${n}번: 돌진 ${r.rush.toFixed(3)}초, 파인 자국 ${r.dug} (60번은 ${base.rush.toFixed(3)}초, ${base.dug})`); check(n + '번의 돌진 시작', Math.abs(r.rush - base.rush) < 0.04, r.rush); check(n + '번의 파인 자국', Math.abs(r.dug - base.dug) <= base.dug * 0.25, r.dug); }
  /* 보스: 첫 돌진부터 연속 돌진, 마지막 한 방까지 규칙과 난수가 그대로. 보스는 두 장에 한 번 다시 그려지므로 그리는 수를 짝수로 */
  const { boss } = kit(G), all = { ...STAGES }, x = G.cv.getContext('2d'), sum = () => { const d = new Uint32Array(x.getImageData(0, 0, G.cv.width, G.cv.height).data.buffer); let a = 5381; for (let i = 0; i < d.length; i++) a = Math.imul(a, 33) ^ d[i]; return a >>> 0; };
  const fight = (phase, lane) => { S.hold = false; seed = 77; STAGES.lane = lane; const e = boss(phase), log = [], seen = new Set(); seed = 77; for (let i = 0; i < 424; i++) { S.hp = 100; S.inv = 9; step(1 / 60); if (i % 4 === 0) draw(); seen.add(e.state); log.push(JSON.stringify([seed, e.x, e.y, e.face, e.state, e.t, e.n, e.far, S.shots.length, S.shake, S.bits.length])); } return { log, seen }; };
  for (const phase of [1, 2]) { const [a, b] = blind(G, () => [fight(phase, false), fight(phase, true)]), i = a.log.findIndex((v, i) => v !== b.log[i]); check(`보스 ${phase}단계의 규칙이 같음`, i < 0, i); if (phase === 2) check('마지막 한 방까지 봄', a.seen.has('still'), [...a.seen].join()); }
  /* 예고의 값: 굳는 때에 방향이 멈추고, 겨누는 동안에만 있음 */
  const aim = G.FOES.boss.beam; for (const [phase, o] of [[1, {}], [1, { n: 1, t: 0.35 }], [2, {}], [2, { n: 3, t: 0.15 }], [2, { state: 'still', t: 1, n: 4 }]]) {
    const e = boss(phase, o), name = phase + '단계 ' + JSON.stringify(o); let bad = 0, n = 0; check(name + ' 겨누는 시간', Math.abs(aim(e).wait - e.t) < 0.11, [aim(e).wait, e.t]);
    while (aim(e).on && n++ < 99) { const was = e.face, held = e.t <= aim(e).lock; S.y += 6; S.inv = 9; step(1 / 60); if (held && e.face !== was) bad++; } check(name + ' 굳은 뒤 방향이 그대로', !bad && e.state === 'rush', [bad, e.state]);
  }
  /* 그림: 겨누면 땅에 보이고, 넘어지거나 최후를 맞으면 예고가 남지 않음 */
  const shows = o => { boss(2, { t: 0.2, ...o }); STAGES.lane = true; draw(); const was = sum(); x.save(); x.translate(-S.cx, -S.cy); G.LAYERS.ground.lanes(); x.restore(); return sum() !== was; };
  check('겨눌 때 예고가 보임', shows({})); check('마지막 한 방의 예고가 보임', shows({ state: 'still' }));
  for (const o of [{ stun: 1 }, { state: 'die' }, { state: 'molt' }, { state: 'rush' }, { state: 'rest' }, { state: 'shoot' }]) check('예고가 없음 ' + JSON.stringify(o), !shows(o));
  Object.assign(STAGES, all); S.hold = false; Math.random = real;
}
