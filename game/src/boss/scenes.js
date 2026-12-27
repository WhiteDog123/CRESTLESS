import { H, K, TAU, W } from '../core/config.js';
import { b, rad, smooth } from '../art/sprite.js';
import { put } from '../art/shapes.js';
import { ROCKS, S, WAVES, gap } from '../core/state.js';
import { chip, kick, often, ring } from '../fx/fx.js';
import { B, BACK, DUST, ONE, RIM, go, hit, model, pane2, puff, seg } from './core.js';
import { wide } from './look.js';
import { restart } from '../play/waves.js';
import { toss } from '../view/brush.js';
const { PI, cos, sin, min, abs, max } = Math;

export function shotOf(e) { const q = e.age; const k = smooth(seg(q, 0.05, 0.55)) * (1 - smooth(seg(q, BACK, 0.5))); return { go: k, zoom: 1 + (S.zoomTo - 1) * k }; }
/* 시험용: 흉폭화 장면으로 바로 감 */
export function demo() { restart(Math.max(0, WAVES.findIndex(w => w.boss))); rage(); }
/* 흉폭화 장면부터. 체크포인트가 부름 */
export function rage() { enter(); S.scene = null; const e = S.foes[0]; e.x = S.x + 230; e.y = S.y; e.face = PI; e.born = S.t; e.hp = B.hp * B.half + 1; go(e, 'rest', B.rest); hit(e, 1, 0, 'cut'); }
/* 갓 나온 보스 한 대 */
export const fresh = (x, y, face) => ({ kind: 'boss', x, y, hp: B.hp, face, state: 'enter', t: 0, age: 0, phase: 1, n: 0, stun: 0, flash: 0, kx: 0, ky: 0, fly: 0, push: 0, drop: 0, shotAt: -9, go: 0, wait: 0, flipA: -9, cd: 0, fell: Array(10).fill(-1), born: -9, v: { shut: 0, open: 0, tilt: 0, lean: 0, tip: 0, drill: 0, spin: 0, roll: 0, on: 0, heat: 0, beat: 0 } });
export function enter() {
  /* 주인공에게서 화면 하나쯤 떨어진, 막힌 것이 없는 곳을 고름 */
  let best = null, top = -1e9;
  for (let k = 0; k < 24; k++) {
    const a = k * TAU / 24, c = cos(a), s = sin(a), wx = S.x + c * 480, wy = S.y + s * 480;
    let room = 999; for (let d = 200; d <= 560; d += 24) { const x = S.x + c * d, y = S.y + s * d; room = min(room, x < RIM.x0 || x > RIM.x1 || y < RIM.y0 || y > RIM.y1 ? -60 : Infinity, ...ROCKS.map(r => gap(r, x, y))); }
    const score = min(room, 90) - abs(s) * 60; if (score > top) { top = score; best = { a, wx, wy }; }
  }
  const { a, wx, wy } = best, face = a + PI;
  const e = fresh(wx, wy, face);
  S.foes = [e]; S.shots = []; S.bossUp = true;
  S.scene = { e, wx, wy, face, t: 0 }; S.boost = false; S.dash = 0; S.vx = S.vy = 0; S.swing = null; S.guard = false; S.lmb = 0; S.moving = false; S.slide = 0;
}
/* 등장: 벽에서 창끝이 나옴 → 정적 → 벽을 부수고 미끄러져 나옴 */
export function sceneStep(dt) {
  const s = S.scene, e = s.e, was = s.t; s.t += dt; const q = s.t, on = t => was < t && q >= t;
  const peek = smooth(seg(q, 0.7, 0.35)), out = seg(q, 1.55, 0.7), d = -400 + 115 * peek + 285 * (1 - (1 - out) ** 2.2), c = cos(s.face), n = sin(s.face);
  e.x = s.wx + c * (168 + d); e.y = s.wy + n * (168 + d); e.v.slide = sin(PI * seg(q, 1.75, 0.75)); e.face = s.face + rad(58) * e.v.slide;
  if (q > 0.7 && q < 1.1) { kick(3, 0); often(60, dt, () => chip({ x: s.wx + c * 14, y: s.wy + n * 14 }, 55, [...DUST, '#ff9a5c'], 90, 2 + Math.random() * 4, 0.4)); }
  if (on(1.6)) { kick(14, 0.06); ring(s.wx, s.wy, 130, '#a5a083', 8); for (let i = 0; i < 34; i++) puff(s.wx, s.wy, 60, 12 + Math.random() * 20, 0.5 + Math.random() * 0.5, DUST, 120); }
  if (q > 1.75 && q < 2.4) often(60, dt, () => puff(e.x - c * 30, e.y - n * 30, 24, 8 + Math.random() * 8, 0.45, DUST, 40));
  if (on(2.6)) { ring(e.x + c * 38, e.y + n * 38, 46, '#ffd3ae', 5); e.born = S.t; }
  if (q >= 3.3) { S.rubble = { t: 6, ...stage(true) }; S.scene = null; go(e, 'aim', ONE.first); e.n = 0; e.face = s.face; }
}
export const view = () => { const q = S.scene.t; return smooth(seg(q, 0, 0.55)) * (1 - smooth(seg(q, 2.75, 0.55))); };
/* 벽과 보스를 한 버퍼에 그려 앞뒤가 맞게 함 */
let stageA = null, stageB = null;
export function stage(still) {
  const s = S.scene, q = s.t, a = max(0, q - 1.62), e = s.e, dir = s.face, wall = [], toss2 = (x, y) => toss(x + 3, y + 1);
  for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) {
    if (r === 3 && (i === 0 || i === 4)) continue;
    const id = r * 6 + i, x = (i - 2.5) * 37 + (r % 2 ? 13 : -5), z = 15 + r * 29, near = Math.hypot(x, z - 60), k = max(0, a - near * 0.0006), f = near < 105 ? 1 : 0.25, vz = 170 * toss2(id, 2) + 60, G = 330, T = (vz + Math.sqrt(vz * vz + 4 * G * z)) / (2 * G), u = min(k, T);
    wall.push(...put([b(toss2(id, 9) > 0.8 ? 'M' : 'S', 0, 0, 0, 35 - 3 * toss2(id, 1), 24, 27, {})], { o: [x + x * 2.2 * u * f, (90 + 260 * toss2(id, 3)) * u * f, max(9, z + (vz * u - G * u * u) * f)], r: [260 * u * (toss2(id, 4) - 0.5) * f, 300 * u * (toss2(id, 5) - 0.5) * f, 260 * u * (toss2(id, 6) - 0.5) * f] }));
  }
  const X = W / 2, Y = H / 2 + 40; wide.clear(e); wide.add(wall, X, Y / K, dir - PI / 2);
  if (!still && q > 0.5) { const out = q > 1.55 && q < 2.25, awake = q > 2.6; wide.add(model({ on: awake || out ? 2 : 0, shut: out ? 1 : 0, drill: q < 1.05 ? (q - 0.5) * 1300 : q < 1.55 ? 715 : 715 + 1700 * min(0.8, q - 1.55), roll: -Math.hypot(e.x - s.wx, e.y - s.wy) / 36 * 57, bank: 20 * e.v.slide, lean: q > 2.2 ? -7 * sin(PI * seg(q, 2.22, 0.4)) : 0 }), X + e.x - s.wx, (Y + (e.y - s.wy) * K) / K, e.face - PI / 2); }
  const [l, k] = wide.finish(false), im = still ? pane2(W, H) : stageA = stageA || pane2(W, H), sh = still ? pane2(W, H) : stageB = stageB || pane2(W, H);
  im.getContext('2d').putImageData(l, 0, 0); sh.getContext('2d').putImageData(k, 0, 0);
  return { im, sh, x: s.wx - X, y: s.wy * K - Y, key: s.wy };
}
