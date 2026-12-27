/* src/page.js 대신: ` 키로 여닫는 치트와 소리 패널. 치트키는 패널이 열려 있을 때만 들음 */
import { cheats } from '../src/cheat.js';
import { cv } from '../src/core/config.js';
import { S } from '../src/core/state.js';
import { input } from '../src/input.js';
import { play } from '../src/loop.js';

export function page(G) {
  const box = document.getElementById('panel'), back = () => { cv.focus({ preventScroll: true }); play(); }; let was = false;
  cheats(G, (name, f, row = 'buttons') => {
    const b = Object.assign(document.createElement('button'), { textContent: name });
    b.onclick = () => { f(G, b); back(); }; document.getElementById(row).append(b); return b;
  }, () => !box.hidden);
  document.addEventListener('keydown', e => { if (e.code !== 'Backquote' || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return; e.preventDefault(); box.hidden = !box.hidden; input.free(!box.hidden); /* 패널을 누를 수 있게 커서를 풀어 줌 */ if (box.hidden && document.activeElement !== cv) back(); }, true); /* 시작 화면과 엔딩이 키를 가로채기 전에 들음 */
  /* 단추는 게임에서 초점을 뺏지 않고, 소리 막대는 놓는 순간 게임으로 돌아감 */
  box.addEventListener('mousedown', e => { was = S.on; if (e.target.type !== 'range') e.preventDefault(); });
  box.addEventListener('contextmenu', e => e.preventDefault());
  box.addEventListener('change', () => { if (was) back(); });
}
