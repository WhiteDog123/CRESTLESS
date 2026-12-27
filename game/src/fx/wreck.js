import { pane } from '../art/shapes.js';
import { Hero } from '../art/knight.js';
import '../art/foe.js';
import { K, TAU, g } from '../core/config.js';
import { FOES } from '../core/registry.js';
import { KIND, Ruin, S } from '../core/state.js';
import { clamp } from '../core/space.js';
import { bitsOf, boom, fly } from './blast.js';
import { SOOT, chip, fume, kick, often, ring } from './fx.js';
import { line, snapTo, stamp } from '../view/brush.js';

/* 파괴 연출: 마지막 모습을 조각내어 날리고, 잔해를 땅에 남김. 판정에는 영향이 없음 */
export const LEFT = 6;
const DEATH = { cut: 'split', bullet: 'shatter', impact: 'overload' };
export const deathOf = (kind, type) => (KIND[kind].death || {})[type] || DEATH[type];
/* 그림을 pick(x, y)가 돌려주는 [번호, 달아오른 단면인지]로 나눔 */
export function pieces(img, pick, ox = Hero.CX, oy = Hero.GY) {
  const n = img.width, src = img.getContext('2d').getImageData(0, 0, n, n).data, map = new Map();
  for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i++) if (src[i * 4 + 3]) {
    const [id, hot] = pick(x, y); let q = map.get(id);
    if (!q) map.set(id, q = { id, x0: x, x1: x, y0: y, y1: y, at: [] });
    q.x0 = Math.min(q.x0, x); q.x1 = Math.max(q.x1, x); q.y1 = y; q.at.push(i, hot);
  }
  return [...map.values()].filter(q => q.at.length > 40).map(q => {
    const w = q.x1 - q.x0 + 1, h = q.y1 - q.y0 + 1, img = pane(w, h), glow = pane(w, h), a = new ImageData(w, h), b = new ImageData(w, h);
    for (let k = 0; k < q.at.length; k += 2) {
      const i = q.at[k], to = ((Math.floor(i / n) - q.y0) * w + i % n - q.x0) * 4, burnt = q.at[k + 1] ? 0.3 : 1;
      for (let c = 0; c < 3; c++) a.data[to + c] = src[i * 4 + c] * burnt; a.data[to + 3] = 255;
      if (q.at[k + 1]) b.data.set([255, 214, 170, 255], to);
    }
    img.getContext('2d').putImageData(a, 0, 0); glow.getContext('2d').putImageData(b, 0, 0);
    return { id: q.id, img, glow, w, h, cx: (q.x0 + q.x1) / 2 - ox, cz: oy - (q.y0 + q.y1) / 2 };
  });
}
/* 옛 윤곽(bare)으로 나누고 그림만 새 모습에서 오려 냄. 조각의 수와 움직임은 옛 그림과 같음 */
function cutUp(img, bare, pick, ox, oy) {
  const list = pieces(bare || img, pick, ox, oy); if (!bare) return list;
  const now = new Map(pieces(img, pick, ox, oy).map(q => [q.id, q])); for (const p of list) { const q = now.get(p.id); if (q) p.skin = { img: q.img, glow: q.glow, x: q.cx - p.cx - q.w / 2, y: p.cz - q.cz - q.h / 2 }; } return list;
}
export function shatter(img, n, ox, oy, far = 9, bare = null) {
  const seeds = [], data = (bare || img).getContext('2d').getImageData(0, 0, img.width, img.width).data;
  for (let k = 0; k < 4000 && seeds.length < n; k++) { const x = Math.random() * img.width | 0, y = Math.random() * img.width | 0; if (data[(y * img.width + x) * 4 + 3] && seeds.every(s => Math.hypot(s[0] - x, s[1] - y) > far)) seeds.push([x, y]); }
  return cutUp(img, bare, (x, y) => { let a = 1e9, b = 1e9, id = 0; seeds.forEach((s, i) => { const d = Math.hypot(s[0] - x, s[1] - y); if (d < a) { b = a; a = d; id = i; } else if (d < b) b = d; }); return [id, b - a < 1.8]; }, ox, oy);
}
export const fling = (w, list, ang, v, up) => { for (const p of list) {
  const a = Math.random() * TAU, c = Math.cos(ang), s = Math.sin(ang), k = v * (0.4 + Math.random() * 0.8);
  w.bits.push({ ...p, x: w.x + p.cx, y: w.y, z: Math.max(2, p.cz), vx: p.cx * 5 + Math.cos(a) * k + c * v * 0.7, vy: Math.sin(a) * k + s * v * 0.7, vz: up * (0.5 + Math.random() * 0.8) + p.cz * 1.5, r: 0, vr: (Math.random() - 0.5) * 22, low: Math.min(p.w, p.h) * 0.4 });
} };
export function blast(w, size) {
  const old = w.bits && 'blast', c = FOES[w.kind].hot, puff = (s, t, col, spread, z, v) => { const a = Math.random() * TAU, r = Math.random() * spread; S.bits.push({ x: w.x + Math.cos(a) * r, y: w.y + Math.sin(a) * r, z: z + Math.random() * 14, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: 20 + Math.random() * 40, up: 1, puff: t, c: col, old, t, s }); };
  for (let i = 0; i < 9; i++) puff((14 + Math.random() * 12) * size, 0.7 + Math.random() * 0.5, SOOT[i % 3], 18 * size, 18, 34);
  for (let i = 0; i < 12; i++) puff((18 + Math.random() * 14) * size, 0.22 + Math.random() * 0.2, c[2 + i % 2], 20 * size, 16, 70);
  for (let i = 0; i < 6; i++) puff((20 + Math.random() * 14) * size, 0.12 + Math.random() * 0.1, c[i % 2], 10 * size, 18, 40);
  for (let i = 0; i < 16; i++) chip(w, 24, c, 150 + Math.random() * 190, 1.5 + Math.random() * 2, 0.35 + Math.random() * 0.3);
  ring(w.x, w.y, 80 * size, c[1], 6, old); w.scorch = 1; if (old) boom(w, size); /* 잔해가 남는 폭발만. 보스가 맞거나 허물을 벗을 때의 작은 폭발은 그대로 */
}
export function wreck(e, ang, how) {
  if (!e.look) FOES[e.kind].look(e);
  const img = pane(Hero.N, Hero.N); img.getContext('2d').drawImage(e.look.img[0], 0, 0);
  const w = { kind: e.kind, x: e.x, y: e.y, ang, how, img, bare: Ruin.bare(e), age: 0, bits: [], scorch: 0, step: 0 };
  S.wrecks.push(w); if (S.wrecks.length > 16) S.wrecks.shift();
  if (w.how === 'shatter') { fling(w, shatter(img, 11, undefined, undefined, 9, w.bare), ang, 130, 190); blast(w, 1); }
  if (w.how === 'split') {
    const L = Math.hypot(Math.cos(ang), Math.sin(ang) * K), ux = Math.cos(ang) / L, uy = Math.sin(ang) * K / L, tilt = Math.abs(uy) > 0.85 ? 0.35 : 0;
    const nx = -uy, ny = ux + tilt, my = Hero.GY - FOES[e.kind].cutAt, side = (x, y) => (x - Hero.CX) * nx + (y - my) * ny;
    w.bits = cutUp(img, w.bare, (x, y) => { const d = side(x, y); return [d > 0 ? 1 : 0, Math.abs(d) < 2.2]; }, Hero.CX, Hero.GY).map(p => { const q = side(p.cx + Hero.CX, Hero.GY - p.cz) > 0 ? 1 : -1; return { ...p, x: w.x + p.cx, y: w.y, z: Math.max(2, p.cz), vx: nx * q * 46 + ux * 40, vy: 0, vz: ny * q < 0 ? 40 : 0, r: 0, vr: q * 1.6, low: Math.min(p.w, p.h) * 0.35, slow: 1 }; });
    w.cut = [ux, uy, my - Hero.GY];
  }
}
export function wreckStep(w, dt) {
  w.age += dt;
  if (w.how === 'split' && w.age > 0.32 && !w.step) { w.step = 1; blast(w, 0.8); kick(5, 0); for (const p of w.bits) { p.slow = 0; p.vz = 130; p.vx *= 2.6; p.vr *= 3; } }
  if (w.how === 'overload' && !w.step) {
    often(60, dt, () => chip(w, 30, FOES[w.kind].hot, 90, 1.5 + Math.random() * 2, 0.35));
    if (w.age > 0.42) {
      w.step = 1; blast(w, 1.35); kick(9, 0); fling(w, shatter(w.img, 14, undefined, undefined, 9, w.bare).filter((p, i) => i % 2), w.ang, 210, 240);
      const c = w.img.getContext('2d'); c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(26,24,31,.78)'; c.fillRect(0, 0, Hero.N, Hero.N);
    }
  }
  if (w.scorch) often(w.age < 2.5 ? 9 : 0, dt, () => fume(w, 10, 7, 0.9, SOOT));
  for (const p of w.bits) fly(p, dt);
}
export function drawWreck(w, list) {
  const a = Math.min(1, LEFT - w.age), heat = clamp(1.3 - w.age * 0.9, 0, 1);
  if (w.how === 'overload') list.push([w.y, () => {
    if (w.step) { g.globalAlpha = a; g.drawImage(w.img, snapTo(w.x - Hero.CX), snapTo(w.y * K - Hero.GY * 0.62), Hero.N, Hero.N * 0.62); g.globalAlpha = 1; return; }
    const p = w.age / 0.42, j = 1 + 3 * p, x = w.x + (Math.random() - 0.5) * j, y = w.y + (Math.random() - 0.5) * j;
    if (!w.white) { w.white = pane(Hero.N, Hero.N); const c = w.white.getContext('2d'); c.drawImage(w.img, 0, 0); c.globalCompositeOperation = 'source-atop'; c.fillStyle = FOES[w.kind].hot[1]; c.fillRect(0, 0, Hero.N, Hero.N); }
    stamp(w.img, x, y); g.globalAlpha = p * (0.55 + 0.4 * Math.sin(w.age * 70)); stamp(w.white, x, y); g.globalAlpha = 1;
  }]);
  for (const p of bitsOf(w)) list.push([p.y, () => {
    g.save(); g.translate(Math.round(p.x), Math.round(p.y * K - p.z)); g.rotate(w.how === 'split' && !w.step ? p.r : Math.round(p.r / (TAU / 24)) * TAU / 24);
    const q = p.skin || p, x = p.skin ? Math.round(q.x) : -Math.round(p.w / 2), y = p.skin ? Math.round(q.y) : -Math.round(p.h / 2);
    g.globalAlpha = a; g.drawImage(q.img, x, y); g.globalAlpha = a * heat; g.drawImage(q.glow, x, y); g.restore();
  }]);
  if (w.cut && w.age < 0.16) list.push([w.y + 1, () => { const [x, y, m] = w.cut, q = 1 - w.age / 0.16, X = w.x, Y = w.y * K + m; line(X - x * 95, Y - y * 95, X + x * 95, Y + y * 95, FOES[w.kind].hot[1], 7 * q); line(X - x * 80, Y - y * 80, X + x * 80, Y + y * 80, '#ffffff', 3.5 * q); }]);
}
