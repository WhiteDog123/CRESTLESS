/* 튜토리얼의 잔상이 할 동작을 진짜 게임에서 녹화해 한 장에 모음. tools/ghost.mjs 가 부름
   색은 세 가지뿐: 흰색, 회색, 짙은 회색. 테두리와 빛의 색, 가로줄은 게임에서 입힘(src/teach/ghost.js) */
import { shine } from '../../src/art/raster.js';
import { guardPress } from '../../src/play/player.js';
import { ACTS as REAL } from '../../src/teach/acts.js';
import { kit } from '../_kit.js';
export default function (G) {
  const { S, Hero, note } = G, { calm } = kit(G), N = Hero.N, { cos, sin, PI, floor, ceil, sqrt } = Math, F = 1 / 60; shine.always = true;
  const RIFLE = REAL.rifle; const go = (...k) => { S.keys.clear(); for (const n of k) S.keys.add(n); };
  /* face: 바라보는 쪽들(도), rate: 1초에 남기는 장 수, do(on, a): on(때) 는 그 때를 지날 때 한 번만 참. 때는 src/teach/acts.js 와 같음 */
  const EIGHT = [0, 45, 90, 135, 180, 225, 270, 315], ACTS = {
    move: { long: 1.3, rate: 30, face: [45], do(on) { if (on(0.25)) go('KeyS', 'KeyD'); if (on(0.95)) go(); } },
    dash: { long: 1, rate: 30, face: [45], do(on) { if (on(0.2)) go('KeyS', 'KeyD'); if (on(0.25)) G.dash(); if (on(0.45)) go(); } },
    slash: { long: 1.65, rate: 20, face: [45, 135, 225, 315], do(on) { for (const c of [0.25, 0.6, 0.95]) if (on(c)) S.lmb = 0.18; } },
    parry: { long: 0.42, rate: 30, face: [0, 45, 90, 135, 180, 225, 270, 315], do(on) { if (on(0.3)) { S.rmb = true; guardPress(); } } },
    rifle: { long: RIFLE.long, rate: 20, face: EIGHT, goes: RIFLE.fire, do(on) { if (on(0.25)) S.weapon = 1; if (on(RIFLE.aim)) S.rmb = true; if (on(RIFLE.walk[0])) go('KeyD'); if (on(RIFLE.walk[1])) go(); if (on(RIFLE.fire)) S.lmb = 0.18; if (on(RIFLE.fire + 0.25)) S.rmb = false; } },
  };
  const all = []; const read = Hero.art.getContext('2d');
  for (const [name, A] of Object.entries(ACTS)) for (const deg of A.face) {
    const a = deg * PI / 180, look = () => { S.mx = S.x + cos(a) * 200 - S.cx; S.my = (S.y + sin(a) * 200) * 0.6 - 20 - S.cy; };
    calm({ weapon: 2, x: 1000, y: 1060, face: a, way: a, hold: true, foes: [], shots: [], hp: 100 }); S.healA = -9; Hero.A.k = ''; Hero.A.cur = null; const step = () => { S.inv = 9; look(); G.step(F); Hero.render(S, G.ramming(), 1); }; for (let i = 0; i < 40; i++) step();
    let was = -1; const x0 = S.x, y0 = S.y, every = 60 / A.rate; for (let i = 0, k = 0; i < A.long * 60; i++) { const t = i * F; A.do(c => was < c && t >= c, a); was = t; step(); if (i >= k * every) { k++; all.push({ name, deg, x: S.x - x0, y: S.y - y0, d: read.getImageData(0, 0, N, N).data }); } }
    S.rmb = false; S.keys.clear();
  }
  /* 동작마다 모든 장이 들어가는 네모로 잘라 붙임 */
  const meta = {}, wide = 2048; let top = 0; const rows = [];
  for (const name in ACTS) {
    const list = all.filter(f => f.name === name); let l = N, t = N, r = 0, b = 0;
    for (const f of list) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (f.d[(y * N + x) * 4 + 3] > 60) { if (x < l) l = x; if (x > r) r = x; if (y < t) t = y; if (y > b) b = y; }
    const w = r - l + 1, h = b - t + 1, cols = floor(wide / w), n = list.length / ACTS[name].face.length;
    meta[name] = { w, h, cx: Hero.CX - l, cy: Hero.GY - t, top, cols, n, rate: ACTS[name].rate, turns: ACTS[name].face.length, ...(ACTS[name].face.length === 1 || ACTS[name].goes ? { go: list.slice(0, n).map((f, i, l) => { const q = l[Math.min(i, floor((ACTS[name].goes || 99) * ACTS[name].rate) - 1)] || f; return [Math.round(q.x), Math.round(q.y)]; }) } : {}) }; rows.push([list, l, t, w, h, cols, top]); top += ceil(list.length / cols) * h;
  }
  const c = Object.assign(document.createElement('canvas'), { width: wide, height: top }), x = c.getContext('2d'), im = x.createImageData(wide, top);
  for (const [list, l, t, w, h, cols, y0] of rows) list.forEach((f, i) => {
    const X = i % cols * w, Y = y0 + floor(i / cols) * h, on = (u, v) => u >= 0 && v >= 0 && u < N && v < N && f.d[(v * N + u) * 4 + 3] > 60;
    for (let v = 0; v < h; v++) for (let u = 0; u < w; u++) { const a = u + l, b = v + t; if (!on(a, b)) continue; const p = (b * N + a) * 4, q = ((Y + v) * wide + X + u) * 4, e = (f.d[p] + f.d[p + 1] + f.d[p + 2]) / 765, k = e > 0.66 ? 255 : e > 0.33 ? 128 : 64; im.data[q] = im.data[q + 1] = im.data[q + 2] = k; im.data[q + 3] = 255; }
  });
  x.putImageData(im, 0, 0); note('META ' + JSON.stringify(meta)); shine.always = false; return c;
}
