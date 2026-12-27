/* 싸움 한 벌: 기사, 적, 보스, 규칙, 그림. 소리, 시작 화면과 엔딩, 입력, 화면 아래의 단추는 없음. 본게임(main.js)과 싸움만 필요한 화면이 씀 */
import './check.js';
import './foes/index.js';
import { Hero } from './art/index.js';
import { Boss } from './boss/index.js';
import { DATA, MH, MW, cv } from './core/config.js';
import { P } from './core/tune.js';
import { FOES, LAYERS, STEPS } from './core/registry.js';
import { STAGES } from './core/stages.js';
import { EDGE, KIND, Ruin, S, WAVES, ramming } from './core/state.js';
import { move, pushOut, ray } from './core/space.js';
import { deathOf } from './fx/wreck.js';
import { ATTACK, hitFoe, takeHit } from './play/combat.js';
import { dash, slash } from './play/player.js';
import { restart, startWave } from './play/waves.js';
import { step } from './play/step.js';
import { basicFoe, direct, spawn } from './foes/common.js';
import { draw } from './view/draw.js';
import { drop } from '../kit/registry.js';

/* 손잡이 하나를 만들어 돌려줌. off, hide 는 화면(scenes/)이 끈 규칙과 뺀 층 */
export function battle({ scene = {}, off = scene.off, hide = scene.hide } = {}) {
  drop(STEPS, (off || {}).steps, 'STEPS');
  for (const k in hide || {}) drop(LAYERS[k], hide[k], 'LAYERS.' + k);
  return { scene, DATA, P, S, FOES, STEPS, LAYERS, STAGES, KIND, WAVES, EDGE, MW, MH, Hero, Ruin, Boss, ATTACK, restart, startWave, step, draw, spawn, basicFoe, direct, hitFoe, takeHit, deathOf, dash, slash, ramming, move, pushOut, ray, cv };
}
