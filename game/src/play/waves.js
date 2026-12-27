import { FOES } from '../core/registry.js';
import { DATA, MH, MW } from '../core/config.js';
import { MAG } from '../core/moves.js';
import { S, WAVES, toCome } from '../core/state.js';
import { spawn } from '../foes/common.js';
import { heal } from './combat.js';
import { effectsReset } from '../fx/effects.js';
import { treadReset } from '../fx/tread.js';
import { skyReset } from '../view/sky.js';

let point = null; /* 체크포인트 */
export function startWave(i) {
  point = null;
  S.wave = i; S.left = { ...WAVES[i].spawn }; S.gap = 0.5; S.rest = 0; S.bossUp = false; S.scene = null; S.spear = null; S.rubble = null;
}
/* 남은 수에 비례해 무작위로 고름 */
function pick(n) {
  let q = Math.random() * n; const kinds = Object.keys(S.left);
  for (const k of kinds) if ((q -= S.left[k]) < 0) return k;
  return kinds.find(k => S.left[k]);
}
export function waveStep(dt) {
  const w = WAVES[S.wave], n = toCome();
  if (w.boss && !S.bossUp) { if ((S.gap -= dt) <= 0) FOES.boss.enter(); return; }
  if (n) {
    if ((S.gap -= dt) > 0 || S.foes.length >= w.max) return;
    const kind = pick(n); spawn(kind); S.left[kind]--; S.gap = w.gap;
  } else if (!S.foes.length) {
    S.rest += dt;
    if (S.rest < DATA.waves.rest) return;
    const end = S.wave === WAVES.length - 1;
    startWave(end ? S.from : S.wave + 1); heal(end ? 100 : DATA.waves.heal);
  }
}
export const EARLY = 0.5; /* 쓰러지고 이만큼 지나야 클릭을 받음 */
/* 체크포인트: 웨이브 도중의 한 자리. mark(f) 로 적어 두면 그 웨이브에서 쓰러진 뒤 resume() 이 웨이브를 처음으로 되돌리고 f 를 불러 그 자리까지 데려감
   적어 둔 것이 없으면 웨이브의 처음부터. 웨이브를 새로 고르거나(restart) 다음으로 넘어가면 지워짐 */
export const mark = go => { point = go; };
export const marked = () => !!point;
export function resume() { const go = point; restart(S.wave); if (go) { go(); point = go; } }
/* S.from: 다시 시작할 웨이브. 평소에는 처음이고, 프로토타입이나 화면 아래 단추가 바꿈 */
export function restart(from = S.from) {
  S.from = from;
  Object.assign(S, { x: MW / 2, y: MH / 2, fx: MW / 2, fy: MH / 2, ox: 0, oy: 0, vx: 0, vy: 0, hp: 100, late: null, stam: 100, ammo: MAG, reload: 0, inv: 1, stun: 0, hurt: 0, bloom: 1, boost: false, slide: 0, healA: -9, dead: 0, deadT: 0, lift: 0.18, lmb: 0, shake: 0, stop: 0, white: 0, foes: [], shots: [], wrecks: [], bits: [], rings: [], beams: [], ghosts: [], marks: [] });
  startWave(from); treadReset(); effectsReset(); skyReset();
}
