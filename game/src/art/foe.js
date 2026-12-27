import { CX, GY, KY, N, RGB, mix, rad, rgb } from './sprite.js';
import { buf } from './hero.js';
import { shine } from './raster.js';
import { cos, hash, pane, sin } from './shapes.js';
import { Ruin } from './ruins.js';
import { flex, scar } from './wounds.js';

const AT = { n: N, cx: CX, gy: GY }, sprites = () => [pane(N, N), pane(N, N)];
export const broken = (e, hp) => e.hp <= 1 && e.hp < hp;
/* 밝은 겉모습: m 바꿀 재료, cool과 warm 평소와 달아올랐을 때의 네 색, lit과 core 해가 드는 쪽의 가는 빛(평소, 달아오름), glow 번지는 빛 */
const pack = (c, a = 255) => (a << 24 | c[2] << 16 | c[1] << 8 | c[0]) >>> 0, INK = pack([16, 16, 34]);
export const skinOf = (m, cool, warm, lit, core, glow) => ({ m, cool: cool.map(rgb), warm: warm.map(rgb), lit: pack(rgb(lit)), core: pack(rgb(core)), glow: [215, 125, 65, 30].map(a => pack(rgb(glow), a)) });
const mask = new Uint8Array(N * N), halo = new ImageData(N, N), h32 = new Uint32Array(halo.data.buffer);
/* 해가 드는 왼쪽 위는 밝게, 반대쪽은 먹선으로 두름. 달아오르면 등판의 빛이 위와 왼쪽으로 번짐(따로 그려, 부서진 조각에는 묻지 않음) */
function edge(body, ground, skin, hot) {
  const D = new Uint32Array(body.data.buffer), P = ground.data, glow = hot > 0.05; let top = N, low = 0, l = N, r = 0; if (glow) h32.fill(0);
  const [X0, Y0, X1, Y1] = buf.box; mask.fill(0);
  for (let y = Y0; y < Y1; y++) for (let x = X0, i = y * N + X0; x < X1; x++, i++) if (D[i] >>> 24) { mask[i] = 1; if (y < top) top = y; low = y; if (x < l) l = x; if (x > r) r = x; }
  for (let y = Math.max(5, top - 5); y < Math.min(N - 5, low + 5); y++) for (let x = Math.max(5, l - 5), i = y * N + x; x < Math.min(N - 5, r + 5); x++, i++) {
    if (mask[i]) { if ((!mask[i - 1] || !mask[i - N]) && mask[i + N] && mask[i + 1]) D[i] = hot > 0.4 ? skin.core : skin.lit; continue; }
    if (glow) { /* 몸에서 멀수록, 등판에서 아래로 갈수록 옅어짐 */
      let d = 9; for (let q = 1; q <= 4 && d > 4; q++) if (mask[i + q * N] || mask[i + q] || q < 4 && mask[i + q * N + q]) d = q;
      const v = (1 - (y - top) / Math.max(1, low - top) * 1.55) * hot, k = d - 1 + (1 - v) * 3.2; if (d < 5 && v > 0 && k < 4) { h32[i] = skin.glow[Math.min(3, k | 0)]; continue; }
    }
    if (mask[i - 1] || mask[i - N]) D[i] = INK;
  }
  for (let y = Y0; y < Y1; y++) for (let i = (y * N + X0) * 4 + 3, m = (y * N + X1) * 4; i < m; i += 4) if (P[i]) P[i] = Math.min(255, Math.max(150, P[i] * 1.45));
  return glow;
}
/* 일반 적의 스프라이트를 갱신. 자세는 종류마다 pose가 정함(turret.js, roller.js). 새 적도 같은 모양으로 만들면 됨
   skin이 있으면 밝은 겉모습으로 그림. hot 달아오른 정도, lift 그늘에서도 제 색을 지키는 정도, lane 돌진 예고의 자세(roller.js), land 내려앉는 중의 자세(settle.js), hurt 맞아서 꺾인 몸과 상처(wounds.js), pale 맞은 순간 하얗게 그릴지 */
export function foe(e, t, { windup, recover, hp }, pose, { skin, hot, lift, lane, land, hurt, pale = e.flash > 0 } = {}) {
  const v = e.look || (e.look = { img: sprites(), roll: 0, walk: 0, vx: 0, vy: 0, x: e.x, y: e.y, t, stun: 0, was: 0, seed: Math.random() * 9 }), dt = Math.max(0, t - v.t), dx = e.x - v.x, dy = e.y - v.y;
  if (dt > 0) { const f = 1 - Math.exp(-14 * dt); v.vx += (dx / dt - v.vx) * f; v.vy += (dy / dt - v.vy) * f; }
  v.stun = e.stun > 0 ? (e.stun > v.was ? 0 : v.stun + dt) : 0; v.was = Math.max(0, e.stun); v.x = e.x; v.y = e.y; v.t = t;
  const sp = Math.hypot(v.vx, v.vy), c = cos(e.face), s = sin(e.face), out = e.stun > 0, fly = e.fly > 0, wind = e.state === 'wind' && !out;
  let parts, yaw, plain;
  const bad = broken(e, hp), calm = bad && !out && !fly, tick = Math.floor((t + v.seed) * 9), jolt = calm && hash(tick, 3) > 0.72, q = ((t + v.seed) * 1.35) % 1, dark = calm && !wind && e.state !== 'rush' && (q > 0.12 && q < 0.2 || q > 0.3 && q < 0.36 || q > 0.62 && q < 0.8);
  const seen = { e, t, v, windup, recover, p: wind ? 1 - e.t / windup : 0, dt, sp, c, s, out, fly, wind, bad, calm, tick, jolt, dark };
  if (lane) { const { roll } = v; v.roll = v.plain ?? roll; v.bare = pose(seen); v.plain = v.roll; v.roll = roll; } /* 예고를 뺀 자세 */
  else if (v.plain !== undefined) { v.roll = v.plain; v.plain = undefined; }
  ({ parts, yaw, plain } = pose({ ...seen, lane, land }));
  const was = skin && RGB[skin.m]; if (skin) { RGB[skin.m] = mix(skin.cool, skin.warm, hot); shine.lift = lift; }
  if (!lane) v.bare = plain ? { parts: plain(), yaw } : (skin || hurt) && { parts, yaw };
  if (hurt) parts = flex(parts, rad(yaw), hurt);
  buf.clear(e); buf.add(parts, CX, GY / KY, rad(yaw));
  const [l, d] = buf.finish(pale);
  if (skin) { RGB[skin.m] = was; shine.lift = null; }
  v.hot = !!skin && edge(l, d, skin, hot); if (v.hot) (v.halo = v.halo || pane(N, N)).getContext('2d').putImageData(halo, 0, 0);
  v.img[0].getContext('2d').putImageData(l, 0, 0); v.img[1].getContext('2d').putImageData(d, 0, 0);
  if (hurt) scar(v.img[0].getContext('2d'), buf.raster, parts, rad(yaw), AT, hurt.list, hurt.look);
}
/* 마지막으로 그린 모습을 밝은 겉모습과 돌진 예고와 내려앉는 자세와 상처 없이 다시 그림. 부서질 때의 난수가 비주얼 단계와 상관없이 같게, 조각은 이 윤곽으로 나눔(fx/wreck.js) */
export function bare(e) {
  if (!e.look.bare) return null; const { parts, yaw } = e.look.bare, c = pane(N, N);
  buf.clear(e); buf.add(parts, CX, GY / KY, rad(yaw)); c.getContext('2d').putImageData(buf.finish(false)[0], 0, 0); return c;
}
Object.assign(Ruin, { foe, bare, broken });
