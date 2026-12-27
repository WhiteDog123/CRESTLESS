/* 기사의 그림 한 벌. 폐허와 적의 그림은 불러오지 않음(모두 묶은 것은 art/index.js) */
import { CX, GY, N } from './sprite.js';
import { A, HEAL, art, eye, ghost, ground, muzzle, old, render, steel, still, tint, wearOf } from './hero.js';
import { feather } from './feather.js';
import { coat, life } from './life.js';
import { strike } from './strike.js';
import { dash } from './dash.js';
import { ram } from './ram.js';
import { flinch, jolted, recoil } from './hero-poses.js';

export const Hero = { HEAL, wearOf, eye, old, tint, N, CX, GY, art, ground, render, muzzle, ghost, steel, recoil, jolted, flinch, feather, strike, life, coat, still, A, dash, ram };
