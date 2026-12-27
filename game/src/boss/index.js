import { ORANGE } from '../art/fire.js';
import { HOTS, LIGHT, armored, crash, hit, touch } from './core.js';
import { demo, enter, rage, sceneStep, shotOf, stage, view } from './scenes.js';
import { spearStep, stepBoss } from './fight.js';
import { at, bar, beam, drawBoss, drawSpear, lane, look } from './look.js';
import { mark, marked } from '../play/waves.js';
import { K, g } from '../core/config.js';
import { FOES } from '../core/registry.js';
import { S, focus, ramming } from '../core/state.js';
import { between } from '../foes/common.js';
import { flexing, reel } from '../fx/impact.js';
import { white } from '../fx/rifle.js';
import { ell } from '../view/brush.js';

const shadow = e => { if (e.phase === 2 && e.v.heat > 0.05) for (const [r, a] of [[92, 0.12], [66, 0.16], [40, 0.2]]) { g.globalAlpha = (a + 0.12 * e.v.beat) * e.v.heat * 0.8; ell(e.x, e.y * K, r, '#ff7a30'); g.globalAlpha = 1; } at(e.look.img[1], e); };
/* 달아오를수록 크고 밝은 빛. 최후에는 가슴에서 흰빛이 샘. 벽을 뚫고 나오기 전에는 숨김 */
const HEAT = [255, 140, 70], WHITE = [255, 226, 196], shine = (e, add, flick) => {
  const q = e.v.heat; if (S.scene && S.scene.t < 1.55) return;
  add(e.x, e.y, 120 + 190 * q, HEAT, (0.3 + 0.62 * q) * flick, 40, e, e.state === 'die' ? 0 : 30 * q);
  if (e.state === 'die' && e.age > LIGHT) { const u = Math.min(1, e.age - LIGHT); add(e.x + Math.cos(e.face) * 34, e.y + Math.sin(e.face) * 34, 120 + 260 * u, WHITE, 1.1 * u, 50, e, 60 * u); }
};
export const Boss = { focus, shotOf, demo, enter, sceneStep, view, stage, hit, crash, bar, spearStep, drawSpear, touch, armored };

FOES.boss = {
  enter, /* 웨이브가 부름 */
  heavy: true, // 래밍에 날아가지 않음
  darkens: true, // 나타나면 구름이 해를 가림
  shine, // 몸이 내는 빛
  step(e, dt) { stepBoss(e, dt); if (e.state === 'molt' && !marked()) mark(rage); }, // 흉폭화부터는 쓰러져도 여기서 다시
  look, draw: e => { const [, , x, y] = reel(e); g.save(); g.translate(Math.round(x), Math.round(y * K)); drawBoss(e); g.restore(); }, hit: (e, dmg, ang, push, type) => hit(e, dmg, ang, type, push), stays: e => !e.done,
  rammed: e => { if (e.state !== 'rush') return false; if (ramming()) crash(e); return true; },
  show: (e, i, frame) => { if (S.scene) return; if (S.dead ? !e.look : frame % 2 || !e.look || e.flash > 0) look(e); else if (!S.dead && (flexing(e) || white(e))) between(e.v, () => look(e)); },
  wounds: { plate: 'O', tall: 44, wide: 34, near: 24, size: 1.7, heart: null, out: 26, low: 14, hole: { r: 10, gap: 19, most: 6, from: [44, 26, 8], step: 6 } }, // 상처의 자리는 등판(art/boss.js 의 core)
  beam, // 돌진 예고의 값
  under: e => { lane(e); shadow(e); },
  top: '#FF9A5C', hot: HOTS, blaze: ORANGE, flash: [255, 128, 58], shot: ['#d85a30', '#ff9a5c', '#ffd3ae'],
};
