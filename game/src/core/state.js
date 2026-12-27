import { Ruin } from '../art/ruins.js';
import { DATA, H, K, MH, MW, VH, W } from './config.js';
import { MAG, RAM_AT, START } from './moves.js';

/* 적 능력치(data/foes.js). 새 적은 데이터에 적기만 하면 여기에 들어옴 */
export const KIND = Object.fromEntries(Object.entries(DATA.foes).map(([k, v]) => [k, { ...v, r: v.radius }]));
export const WAVES = DATA.waves.list.map(w => w.boss ? { boss: true, max: 1, gap: 1, spawn: {}, attack: {} } : w);
/* 남은 적 가운데 아직 나오지 않은 수 */
export const toCome = () => Object.values(S.left).reduce((a, b) => a + b, 0);
export { Ruin };
export const GROUND = Ruin.build(MW, MH, DATA.map), ROCKS = Ruin.rocks, { gap, bend } = Ruin;
export const EDGE = { x0: 44, x1: MW - 44, y0: 112, y1: MH - 60 };
export const S = {
  on: false, speed: 1, t: 0, x: MW / 2, y: MH / 2, fx: MW / 2, fy: MH / 2, ox: 0, oy: 0, cx: MW / 2 - W / 2, cy: MH * K / 2 - VH / 2, vx: 0, vy: 0, face: 0, mx: W / 2 + 120, my: H / 2, moved: 0,
  hp: 100, inv: 0, hurt: 0, stun: 0, dead: 0,
  weapon: START, ammo: MAG, reload: 0, magFlash: 0, fireCd: 0, bloom: 1, ready: false, readyT: 0, lmb: 0, rmb: false,
  stam: 100, stamWait: 0, stamFlash: 0, swing: null, combo: 0, comboT: 0,
  guard: false, parryT: 0, lastGuard: -9, late: null, dash: 0, dashCd: 0, dx: 0, dy: 0, boost: false, slide: 0, pow: 0,
  keys: new Set(), foes: [], shots: [], healA: -9, healFrom: 0, wave: 0, from: 0, left: { ...WAVES[0].spawn }, gap: 0.5, rest: 0, hold: false,
  run: 0, way: 0, moving: false, turnS: 0, ghostT: 0, dashLen: 1, parryA: -9, shoveA: -9, fireA: -9, fireCrit: false,
  deadT: 0, lift: 0, zoomTo: 1.5, scene: null, bossUp: false, spear: null, rubble: null, white: 0,
  wrecks: [], beams: [], ghosts: [], rings: [], bits: [], marks: [], shake: 0, stop: 0
};
/* 부스트로 밀치는 중 */
export const ramming = () => S.boost && S.pow >= RAM_AT;
/* 변신하는 보스. 그동안 화면이 보스를 보고 기사는 멈춤 */
export const focus = () => S.foes.find(e => e.state === 'molt');
