/* 켜진 비주얼 단계에 맞춰 기사의 그림을 고름. 기사를 그리기 전에 부름 */
import { Hero } from '../art/knight.js';
import { shine } from '../art/raster.js';
import { DATA } from '../core/config.js';
import { STAGES } from '../core/stages.js';

for (const k of ['feather', 'strike', 'life', 'dash']) Object.assign(Hero[k], DATA.look[k === 'feather' ? 'wing' : k]);
export function dressHero() {
  Hero.dash.on = STAGES.dash; Hero.ram.on = STAGES.ram; Hero.steel.on = STAGES.saber; Hero.recoil.on = STAGES.shot; Hero.jolted.k = STAGES.rifle ? DATA.look.rifle.kick : 0;
  Hero.feather.on = STAGES.wing; Hero.strike.on = STAGES.strike; Hero.life.on = STAGES.life; shine.coat = STAGES.life ? Hero.coat : null;
}
