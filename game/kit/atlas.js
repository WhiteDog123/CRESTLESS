/* 셈으로 그린 작은 그림들을 한 장에 모음. 그림은 처음 sheet 를 부를 때 한꺼번에 만듦
     const A = Atlas({ width: 512 }), dot = A.pic(5, 5, (X, Y) => X === Y ? '#ffffff' : 0);
     g.drawImage(A.sheet([1, 0.9, 0.8]), dot.x, dot.y, dot.w, dot.h, x, y, dot.w, dot.h); */
import { rgb } from './model.js';

export function Atlas({ width = 512 } = {}) {
  const all = [], inks = new Map(); let base = null;
  const ink = c => { let v = inks.get(c); if (!v) { const [h, a = 1] = [].concat(c), [r, g, b] = rgb(h); inks.set(c, v = (Math.round(a * 255) << 24 | b << 16 | g << 8 | r) >>> 0); } return v; };
  function build() {
    let X = 0, Y = 0, row = 0;
    for (const o of [...all].sort((a, b) => b.h - a.h)) { if (X + o.w > width) { X = 0; Y += row + 1; row = 0; } o.x = X; o.y = Y; X += o.w + 1; row = Math.max(row, o.h); }
    base = new ImageData(width, Y + row); const b32 = new Uint32Array(base.data.buffer);
    for (const o of all) { for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) { const c = o.f(x, y); if (c) b32[(o.y + y) * width + o.x + x] = ink(c); } delete o.f; }
  }
  return {
    /* f(X, Y) → 색, [색, 투명도], 0. 돌려주는 것의 x, y 는 sheet 를 부른 뒤에 정해짐 */
    pic(w, h, f) { const o = { x: 0, y: 0, w, h, f }; all.push(o); return o; },
    /* 색을 곱한 한 장. 부를 때마다 새로 만드니 받아서 가지고 있을 것 */
    sheet([r, g, b]) {
      if (!base) build(); const { width: W, height: H, data: A } = base, im = new ImageData(W, H), D = im.data; for (let i = 0; i < A.length; i += 4) if (A[i + 3]) { D[i] = A[i] * r; D[i + 1] = A[i + 1] * g; D[i + 2] = A[i + 2] * b; D[i + 3] = A[i + 3]; }
      const c = Object.assign(document.createElement('canvas'), { width: W, height: H }); c.getContext('2d').putImageData(im, 0, 0); return c;
    },
  };
}
