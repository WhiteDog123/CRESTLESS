// 바람(fx/wind.js): 싸울 때 불고, 마지막 적이 터지면 멎고, 다음 웨이브 조금 앞에서 다시 불며, 끄면 옛 그림이고 규칙과 난수를 건드리지 않는지
import { gustAt, weather } from '../src/fx/wind.js';
import { sky } from '../src/view/sky.js';
import { blind, kit } from './_kit.js';
export default function (G) {
  const { S, STAGES, cv, step, draw, check } = G, { run, calm, boss } = kit(G), g = cv.getContext('2d'), real = Math.random; let seed = 1;
  Math.random = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const look = () => { S.on = true; S.shake = 0; const f = S.t, s = seed; draw(); draw(); S.t = f; seed = s; return new Uint32Array(g.getImageData(0, 0, cv.width, cv.height).data.buffer); }, far = (a, b) => a.reduce((n, v, i) => n + (v !== b[i] ? 1 : 0), 0);
  const REST = G.DATA.waves.rest, COVER = G.DATA.look.sky.cover[0], D = G.DATA.look.wind, still = () => { S.hp = 100; S.inv = 9; };
  const only = i => { G.restart(i); calm(); S.wave = i; S.hold = true; S.foes = []; S.x = 1650; S.y = 1085; G.spawn('shoot'); Object.assign(S.foes[0], { x: 1300, y: 1000, drop: 0, cd: 99, stun: 99 }); S.left = {}; S.rest = 0; run(0.4, still); };

  only(1); check('싸울 때 바람이 붊', weather().breath === 1 && weather().gusts > 0, JSON.stringify(weather())); check('구름은 정한 만큼', sky.open === COVER);
  const cloud = () => sky.wind - sky.held, here = () => [...Array(20)].map((_, i) => gustAt(1350 + i * 35, 1100).toFixed(4)).join(); run(0.8, still);
  S.foes = []; S.hold = false; run(0.4, still); { const a = here(), c = cloud(); check('마지막 적 뒤에 멎음', weather().breath === 0, JSON.stringify(weather())); run(0.5, still); check('물결이 그 자리에 멈춤', here() === a); check('구름도 멈춤', Math.abs(cloud() - c) < 1e-9); check('햇빛이 넓게 듦', weather().cover < COVER, weather().cover); }
  run(REST - 0.9 - D.wake + 0.35, still); check('다음 웨이브 앞에서 다시 붊', S.wave === 1 && weather().breath > 0.3, S.rest + JSON.stringify(weather())); run(3, still); check('구름이 돌아옴', S.wave === 2 && weather().cover > 0.2, weather().cover);

  /* 보스 앞에서는 먹구름이 올 때까지 멎어 있음 */
  only(G.WAVES.length - 2); S.foes = []; S.hold = false; run(REST - 0.1, still); check('보스 앞에서는 멎어 있음', weather().breath === 0, JSON.stringify(weather())); run(G.DATA.look.sky.turn[1] + 1.5, still); check('먹구름과 함께 다시 붊', S.foes.some(e => G.FOES[e.kind].darkens) && weather().breath > 0.5, JSON.stringify([weather(), sky.storm]));
  /* 보스의 최후 뒤에는 멎은 채로 새벽까지 */
  { S.hold = false; const e = boss(2, { hp: 1, state: 'rest', t: 9 }); run(1, still); S.scene = null; e.state = 'rest'; G.Boss.hit(e, 99, 0, 'cut'); let hush = 0; run(12, () => { still(); if (!S.foes.length && !S.scene) hush++; return !(hush > 60); }); check('보스가 사라지면 멎음', weather().breath === 0, JSON.stringify(weather())); }

  /* 끄면 곧바로 옛 그림. 켜면 보임 */
  for (const depth of [true, false]) { STAGES.depth = depth; const t = depth ? '' : ' (옛 배경)'; STAGES.wind = false; only(1); run(1.2, still); const off = look(); STAGES.wind = true; look(); S.t += 0.05; const on = look(); S.t -= 0.05; STAGES.wind = false; S.t += 0.05; const was = look(); check('켜면 보임' + t, far(on, was) > 500, far(on, was)); let n = 0; for (; n < 40; n++) { S.t += 0.05; look(); } check('끈 채로도 오류가 없음' + t, off.length === was.length); }
  STAGES.depth = true; STAGES.wind = true;
  /* 규칙과 난수 */
  blind(G); const story = on => { STAGES.wind = on; seed = 9; G.restart(1); calm(); S.wave = 1; S.t = 100; const log = []; let n = 0; run(10, t => { still(); if (S.foes[0] && !(S.foes[0].drop > 0) && n % 50 === 0) G.hitFoe(S.foes[0], 999, 0.4, 200, 'cut'); if (n++ % 10 === 0) draw(); log.push(JSON.stringify([seed, S.wave, S.rest, S.foes.map(e => [e.x, e.y, e.hp, e.state])])); }); return log; };
  { const a = story(true), b = story(false); check('켜고 꺼도 규칙이 같음', a.every((v, i) => v === b[i])); } STAGES.wind = true;
  G.restart(0); check('다시 시작하면 처음의 바람', weather().gusts === 0 && weather().breath === 1 && weather().cover === COVER); Math.random = real;
}
