// 시작 화면과 엔딩의 그림. _hash.js 와 함께 씀
import { cut } from '../src/story/logo.js';
import { title } from '../src/story/title.js';
import { dawn } from '../src/story/dawn.js';
import { setDpr } from '../src/core/config.js';
export default function ({ cv, note }) {
  setDpr(1); const h = () => { const d = new Uint32Array(cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data.buffer); let a = 5381; for (let i = 0; i < d.length; i++) a = Math.imul(a, 33) ^ d[i]; return (a >>> 0).toString(36); };
  const all = (name, f, at) => note(name + ' ' + at.map(v => { f(...v); return h(); }).join(' '));
  all('시작 화면', title, [[0, 1], [0, 3.3], [0.3, 2], [0.53, 2], [0.7, 2], [0.95, 2], [1.1, 2], [1.25, 2]]);
  all('로고', cut, [0, 0.2, 0.64, 1, 1.5, 2.5].map(t => [t, t + 1]));
  all('엔딩', dawn, [0, 2, 3.3, 5, 6.8, 7.4, 8, 9.6, 11, 12.5].map(t => [t, t]));
}
