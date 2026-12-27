import { P } from './tune.js';
import { DATA } from './config.js';

const Q = DATA.player;
export const MAG = Q.magazine, CRIT = 0.08, GUARD_ARC = 1.3, PARRY_LATE = Q.parryLate, PARRY_AGAIN = Q.parryAgain, RAM_AT = 0.8;
export const SPUN = 0.65, SW = [
  { t: 0.2, arc: 2.3, r: 66, cost: 10, dmg: Q.slashDamage },
  { t: 0.2, arc: 2.3, r: 66, cost: 10, dmg: Q.slashDamage },
  { get t() { return P.spin; }, r: 84, cost: 18, dmg: Q.spinDamage, spin: true }
];
export const START = 2; /* 처음에 드는 무기. 1 라이플, 2 사벨 */
