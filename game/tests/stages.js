// 비주얼 단계(STAGES): 어떤 조합에서도 오류가 없고, 규칙은 그대로이며, 게임 중에 바꾸면 곧바로 보이는지
import { kit, F } from './_kit.js';
import { NOT } from './_effects.js';
export default function (G) {
  const { S, STAGES, LAYERS, cv, step, draw, check, hitFoe, takeHit, Hero, Boss } = G, { run, boss, calm, key, face, mouse } = kit(G), names = Object.keys(STAGES).filter(k => !NOT.includes(k)) /* 따로 검사하는 단계는 _effects.js 에 */, g = cv.getContext('2d');
  const real = Math.random; let seed = 1; const roll = s => { seed = s; Math.random = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const set = n => names.forEach((k, i) => { STAGES[k] = !!(n >> i & 1); }), ALL = (1 << names.length) - 1;
  const look = () => { S.on = true; S.shake = 0; const f = S.t; draw(); draw(); S.t = f; return new Uint32Array(g.getImageData(0, 0, cv.width, cv.height).data.buffer); };
  const far = (a, b) => { let n = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) n++; return n; };
  STAGES.hud = false; /* 옛 띠의 높이에서 봄 */
  check('기본값은 모두 켜짐', names.length >= 4 && names.every(k => STAGES[k] === true), JSON.stringify(STAGES));

  G.restart(4); run(2.1); /* 조합마다 규칙이 같은지는 stages-rules-1, 2, 3.js */

  /* 멈춘 한 장면에서 바꿔 봄 */
  Math.random = () => 0.5; calm(); S.hold = true; S.foes = []; S.keys.clear(); S.x -= 200; key('KeyD'); run(0.7); key('KeyD', false); run(0.1); key('KeyD'); key('Space'); G.dash(); run(0.4); S.keys.clear(); run(0.5); key('KeyD'); run(0.6); S.keys.clear();
  { G.spawn('shoot'); const e = S.foes[0]; Object.assign(e, { x: S.x + 90, y: S.y + 10, drop: 0, hp: 1 }); G.hitFoe(e, 9, 0, 100, 'bullet'); S.foes = []; S.stop = 0; run(0.1); S.weapon = 2; S.combo = 2; S.comboT = 0.4; S.lmb = 0.1; run(0.35); S.weapon = 1; S.swing = null; S.bloom = 0; S.rmb = true; S.fireCd = 0; S.ammo = 3; S.lmb = 0.1; run(0.15); S.rmb = false; S.weapon = 2; S.inv = S.dash = 0; S.parryT = 0.1; takeHit(S.face, 9, 9); run(0.16); S.inv = S.parryT = 0; S.weapon = 1; takeHit(S.face, 9, 9); run(0.12); S.weapon = 2; S.inv = S.dash = S.stop = 0; S.lastGuard = -9; takeHit(S.face, 9, 9, () => {}); run(0.05); mouse(2, true); mouse(2, false); run(0.02); G.spawn('charge'); Object.assign(S.foes.at(-1), { x: S.x - 120, y: S.y + 40, drop: 0, state: 'wind', t: 0.3 }); hitFoe(S.foes.at(-1), 1, 0, 0, 'bullet'); } /* 터짐, 회전 베기, 조준 사격, 패링, 피격, 늦은 패링, 겨누다 총에 맞은 돌격기 */
  set(0); const none = look();
  const ALONE = ['weight', 'glare', 'arrive', 'dash', 'rifle', 'crumble', 'ram']; /* 보스나 떨어지는 적, 대시, 막 쏜 총알이 있어야 보이는 단계는 저마다의 검사에서 */
  names.forEach((k, i) => { if (ALONE.includes(k)) return; set(1 << i); let on = far(look(), none); if (k === 'depth' || k === 'life' || k === 'wind') { set(1); const day = look(); set(1 | 1 << i); on = on && k === 'depth' ? 0 : far(look(), day); } /* depth 는 빛 위에서만 보임. life 의 결과 wind 의 햇빛도 */ check(`${k} 하나만 켜면 그림이 달라짐`, on > 30, on); set(0); const off = far(look(), none); check(`${k} 끄면 곧바로 되돌아옴`, off === 0, off); });
  const extra = ['ground.long', 'air.bloom', 'ground.stones', 'air.push', 'ground.glint', 'ground.fallen', 'ground.traces', 'ground.effects', 'ground.feet', 'ground.lanes', 'ground.glow', 'depth.dust', 'depth.effects', 'air.flare', 'air.hit', 'air.parry', 'air.late', 'screen.dim'].map(n => n.split('.')), kept = extra.map(([a, b]) => LAYERS[a][b]);
  for (const [a, b] of extra) LAYERS[a][b] = () => {}; check('모두 끄면 새 층은 아무것도 그리지 않음', far(look(), none) === 0); extra.forEach(([a, b], i) => { LAYERS[a][b] = kept[i]; });

  /* 보스를 그려 둔 채 바꿔도 다시 칠해지고, 쓰러질 때 두 눈이 보임 */
  S.hold = false; const e = boss(1); draw(); draw(); set(0); draw(); const was = e.look; set(1); draw(); check('보스도 곧바로 다시 칠함', e.look !== was);
  for (const n of [0, ALL]) { set(n); calm(); S.hold = true; S.foes = []; S.keys.clear(); run(0.3); S.face = 1.57; S.hp = 3; S.inv = 0; takeHit(0, 25, 45); let two = 0; run(0.7, () => { draw(); if (Hero.eye.on) two = Math.max(two, Hero.eye.at.length); }); check('쓰러질 때 눈빛 두 점 ' + n, two === 2, two); }
  set(ALL); STAGES.hud = true; S.hold = false; Math.random = real;
}
