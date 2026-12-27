/* 공개판이 시작되는 곳. tools/build.mjs 가 이 파일부터 이어진 코드를 하나로 묶음
   수치 막대와 다른 화면으로 가는 링크, 데이터 검사가 없고, 치트와 소리 조절은 ` 키로 여는 패널에 있고, 화면을 창에 맞춤 */
import './first.js';
import '../data/player.js';
import '../data/foes.js';
import '../data/waves.js';
import '../data/map.js';
import '../data/look.js';
import '../data/sound.js';
import '../data/teach.js';
import '../src/main.js';
import { cv } from '../src/core/config.js';

/* 게임 화면 밖의 남는 자리를 눌러도 게임이 멈추지 않고, 화면 안을 누른 것과 같게 함 */
for (const type of ['mousedown', 'contextmenu']) document.addEventListener(type, e => {
  if (e.target === cv || e.target.closest('#panel')) return;
  e.preventDefault(); cv.dispatchEvent(new MouseEvent(type, e));
});
