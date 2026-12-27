/* 게임과 소리를 잇는 곳. main.js 가 start 를 한 번, loop.js 가 frame 을 프레임마다 부름 */
import { cv } from '../core/config.js';
import { Music, inside, loadAll, loadSong, log, loops, noLoops, play, sleep, volume, wake } from './engine.js';
import { panel } from './panel.js';
import { frame as look, install } from './watch.js';

export function start(G) {
  install(G); G.Sound = { log, loops, play, volume, Music, frame, inside };
  if (log) return;
  loadAll(); loadSong('2');
  panel();
  cv.addEventListener('mousedown', wake); cv.addEventListener('keydown', wake);
  /* 다른 곳을 누르면 게임과 함께 소리도 멈춤. 소리 크기를 맞출 때만 음악을 계속 들려줌 */
  cv.addEventListener('blur', e => { noLoops(); if (!e.relatedTarget || !e.relatedTarget.closest('.sound')) sleep(); });
}
export function frame(dt) { wake(); look(dt); }
