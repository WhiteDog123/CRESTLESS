/* 비주얼 단계를 켜고 꺼도 규칙이 같은지. 처음 네 단계는 모든 조합을, 나중에 더한 단계는 모두 끈 것과 모두 켠 것으로. 나중 단계끼리의 조합은 effects-*.js 와 _combos-*.js
   stages-rules-1, 2, 3.js 가 나누어 돌림. at: 몇 번째, many: 몇으로 나눔. 모두 끈 0번은 견줄 바탕이라 늘 넣음 */
import { blind, kit, F } from './_kit.js';
import { NOT } from './_effects.js';
export function rules(G, at, many) {
  const { S, STAGES, step, draw, check, hitFoe, takeHit, Boss } = G, { run, calm, key, face } = kit(G), names = Object.keys(STAGES).filter(k => !NOT.includes(k)) /* 따로 검사하는 단계는 _effects.js 에 */;
  const real = Math.random; let seed = 1; const roll = s => { seed = s; Math.random = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const set = n => names.forEach((k, i) => { STAGES[k] = !!(n >> i & 1); }), ALL = (1 << names.length) - 1;

  /* 부스트, 미끄러짐, 걷기, 사격, 폭발, 보스를 짧게 훑음 */
  const play = n => {
    roll(5); G.restart(1); calm(); S.keys.clear(); S.wave = 1; let drew = 0; const mid = i => { if (i % 10 === 0) { draw(); drew++; } };
    let i = 0; const go = (t, f) => run(t, () => { S.hp = Math.max(S.hp, 40); f && f(); mid(i++); });
    key('KeyD'); key('Space'); go(0.6); key('KeyW'); go(0.3); key('Space', false); key('KeyD', false); key('KeyW', false); go(0.5); key('KeyA'); go(0.6); key('KeyA', false); go(0.9);
    if (S.foes[0]) { face(S.foes[0]); S.lmb = 0.1; go(0.2); hitFoe(S.foes[0], 9, 0, 100, n % 2 ? 'impact' : 'bullet'); go(0.6); }
    G.restart(4); go(2.1); Boss.demo(); go(1.1);
    S.inv = 0; S.hp = 3; S.scene = null; for (const e of S.foes) e.state = 'heat'; run(0.6); S.inv = 0; S.dash = 0; takeHit(0, 25, 45); run(0.6, () => mid(i++)); if (drew % 2) draw(); /* 보스의 달아오름은 두 프레임에 한 번 그릴 때 바뀌므로, 조합마다 같은 차례에서 시작하게 함 */
    return [S.x, S.y, S.hp, S.dead, seed, S.foes.map(e => [e.kind, e.hp, e.x, e.y, e.state].join()), S.bits.length].join('|');
  };
  const more = ALL - 15, list = [0, ...Array.from({ length: 16 }, (_, i) => [i, i + more]).flat().filter((v, i, a) => a.indexOf(v) === i).filter((n, i) => n && i % many === at)];
  let first = null; for (const n of list) { set(n); let end; try { end = blind(G, () => play(1)); } catch (e) { check('조합 ' + JSON.stringify(STAGES), false, e.stack); continue; } if (first === null) first = end; check('규칙이 같음 ' + JSON.stringify(STAGES), end === first, end + ' / ' + first); }
  set(ALL); Math.random = real;
}
