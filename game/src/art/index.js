/* 모든 그림을 묶은 것. 기사만 필요하면 knight.js, 뜰만 필요하면 ruins.js */
import { Buffer3 } from './raster.js';
import { b, rad, smooth, snap } from './sprite.js';
import { roller } from './roller.js';
import { boss } from './boss.js';
import { bone, put } from './shapes.js';
import { Hero } from './knight.js';
import { Ruin } from './ruins.js';
import './foe.js';

Object.assign(Ruin, { roller, boss, bone, put });
Object.assign(Hero, { kit: { boss, put, bone, b, Buffer3, rad, smooth, snap }, Ruin });
export { Hero, Ruin };
