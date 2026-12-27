/* 게임 화면 아래의 단추: 화면 고르기, 치트키, 화면마다의 단추 */
import list from '../scenes/index.js';
import { DATA, cv } from './core/config.js';
import { cheats } from './cheat.js';
import { play } from './loop.js';

export function page(G) {
  const links = document.getElementById('scenes');
  const add = (name, f, row = 'buttons') => {
    const b = Object.assign(document.createElement('button'), { textContent: name });
    b.onmousedown = e => e.preventDefault(); /* 게임에서 초점을 뺏지 않음 */
    b.onclick = () => { f(G, b); cv.focus({ preventScroll: true }); cv.scrollIntoView({ block: 'nearest' }); play(); };
    document.getElementById(row).append(b); return b;
  };
  if (G.scene.cheats) cheats(G, add);
  for (const [name, f] of G.scene.buttons || []) add(name, f);
  for (const [id, title] of list) links.append(Object.assign(document.createElement(id === DATA.sceneName ? 'b' : 'a'), { textContent: title, href: '?scene=' + id }));
}
