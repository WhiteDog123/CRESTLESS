/* 강한 빛. 과부하 폭발과 보스의 최후, 조준 사격이 터질 때 번짐이 먼저 피고, 스러지는 동안 벽과 적과 기사의 긴 그림자가 남음
   번짐은 터진 곳마다, 그림자는 한 화면에서 가장 센 빛 하나에만. 원래 하얀 곳은 더 하얘지지 않고, 패링에는 쓰지 않음
   규칙과 S 의 값은 건드리지 않음. 시계(glareClock)는 게임이 멈춘 동안에도 감. 수치는 data/look.js, 어디서 터졌는지는 bang.js */
import { Hero } from '../art/knight.js';
import { pane } from '../art/shapes.js';
import { DATA, H, K, W, calm, cv, g } from '../core/config.js';
import { FOES } from '../core/registry.js';
import { STAGES } from '../core/stages.js';
import { Ruin, S } from '../core/state.js';
import { bangs } from './bang.js';
import { cl, out3 } from './dots.js';
const { abs, cos, floor, hypot, max, min, round, sin } = Math, D = DATA.look.glare, mix = (a, b, u) => a + (b - a) * u;

/* ---------- 빛. n: 0 조준 사격, 1 과부하, 2 보스 ---------- */
const lights = [], HIGH = [24, 30, 60], BLUE = [70, 140, 255]; let known = new WeakSet(), fired = -9, clock = 0, busy = false, cast = null;
const add = (n, x, y, t, c) => { lights.push({ x, y, z: HIGH[n], t, far: D.far[n], halo: D.halo[n], b: D.glow[n], p: D.shade[n], life: D.last[n], c }); if (lights.length > 6) lights.shift(); }; /* t 가 0보다 작으면 아직 켜지기 전 */
const glowOf = o => o.t < 0 ? 0 : o.t < 0.03 ? o.b : o.b * (1 - cl((o.t - 0.03) / (o.life * 0.72))) ** 1.5, darkOf = o => o.t < 0 || o.t > o.life ? 0 : o.p * min(1, o.t / 0.03) * (1 - cl((o.t / o.life - 0.5) / 0.5)) ** 0.9;
export function glareClock(dt) { clock += dt; for (const o of lights) o.t += dt; for (let i = lights.length; i--;) if (lights[i].t > lights[i].life) lights.splice(i, 1); }
export function glareStep() {
  if (S.fireA !== fired) { fired = S.fireA; if (S.fireCrit && S.t - fired < 0.05) add(0, S.x + cos(S.face) * 46, S.y + sin(S.face) * 46, 0, BLUE); }
  for (const b of bangs) if (!known.has(b)) { known.add(b); if (b.grade) add(b.grade, b.x, b.y, b.grade > 1 ? -DATA.look.blast.hold : 0, FOES[b.w.kind].flash || [255, 128, 58]); }
}
export function glareReset() { lights.length = 0; cast = null; fired = S.fireA; drawnBy = null; AIR.at = -9; }
export const shining = () => lights; /* 검사용 */
/* 그림자를 드리울 빛. 비슷한 빛이 잇달아 터져도 방향이 튀지 않게, 지금 것이 반쯤 스러진 뒤에야 넘겨줌 */
function strongest() { if (cast && (cast.t > cast.life || !lights.includes(cast))) cast = null; for (const o of lights) if (o !== cast && o.t >= 0 && (!cast || darkOf(cast) < 0.5 * cast.p && o.t < cast.t || o.far > cast.far * 1.4)) cast = o; return cast; }

/* ---------- 긴 그림자 ---------- */
let veil = null, drawnBy = null, drawnAt = -9, VX = 0, VY = 0; /* 그림자의 모양은 1/30초마다 다시 만들고, 그 사이에는 짙기만 바꿈 */
function rows(x, p) { let y0 = 1e9, y1 = -1e9; for (const q of p) { y0 = min(y0, q[1]); y1 = max(y1, q[1]); } y0 = max(0, round(y0)); y1 = min(H, y1); for (let y = y0; y < y1; y++) { let a = 1e9, b = -1e9; for (let i = 0; i < p.length; i++) { const s = p[i], e = p[(i + 1) % p.length], yy = y + 0.5; if ((s[1] > yy) === (e[1] > yy)) continue; const v = s[0] + (e[0] - s[0]) * (yy - s[1]) / (e[1] - s[1]); a = min(a, v); b = max(b, v); } a = max(0, round(a)); b = min(W, round(b)); if (b > a) x.fillRect(a, y, b - a, 1); } }
const hull = p => { p.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const turn = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = q => { const r = []; for (const v of q) { while (r.length > 1 && turn(r[r.length - 2], r[r.length - 1], v) <= 0) r.pop(); r.push(v); } r.pop(); return r; }; return half(p).concat(half([...p].reverse())); };
export function drawLong() { if (STAGES.glare && lights.length) shadows(); }
function shadows() {
  const f = strongest(), a = f ? darkOf(f) : 0; if (a < 0.04) return; const stain = () => { const was = g.globalAlpha; g.globalAlpha = D.dark * a * was; g.drawImage(veil, VX, VY); g.globalAlpha = was; };
  if (drawnBy === f && f.t >= drawnAt && f.t - drawnAt < (f.t < 0.06 ? 0.01 : 0.03) && abs(S.cx - VX) < 12 && abs(S.cy - VY) < 12) return stain(); drawnBy = f; drawnAt = f.t; busy = true; veil = veil || pane(W, H);
  const x = veil.getContext('2d'), X = VX = floor(S.cx), Y = VY = floor(S.cy), u = f.t / f.life, long = u < 0.14 ? mix(0.4, 1, out3(u / 0.14)) : mix(1, 0.4, cl((u - 0.4) / 0.6) ** 1.4), away = (px, py) => { const dx = px - f.x, dy = py - f.y, d = hypot(dx, dy) || 1; return [dx / d, dy / d, d]; };
  x.imageSmoothingEnabled = false; x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'copy'; x.fillStyle = 'rgba(0,0,0,0)'; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'source-over'; x.fillStyle = '#000';
  /* 벽과 기둥: 밑면을 빛의 반대쪽으로 늘인 모양 */
  for (const b of Ruin.props) for (const q of b.own) {
    const d = away(q.x, q.y)[2]; if (d > f.far || q.x < X - 260 || q.x > X + W + 260) continue; const l = max(20, b.tall) * 3.1 * long, r = q.rr, hw = q.hw + r * 0.75, hd = q.hd + r * 0.75, P = []; if (d < hw * 0.4) continue;
    for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const px = q.x + i * hw * q.c - j * hd * q.s, py = q.y + i * hw * q.s + j * hd * q.c, [vx, vy] = away(px, py); P.push([px - X, py * K - Y], [px + vx * l - X, (py + vy * l) * K - Y]); }
    rows(x, hull(P));
  }
  /* 기사와 적: 서 있는 모습 그대로 땅에 눕힘. 색은 아래에서 한꺼번에 입힘 */
  const lay = (im, px, py) => {
    const [ux, uy, d] = away(px, py); if (d > f.far) return; const n = im.width, me = n === Hero.N, gx = me ? Hero.CX : n / 2, gy = me ? Hero.GY : n * 0.58, q = 2.4 * long, side = ux > 0 ? 1 : -1;
    x.setTransform(-uy * side, ux * K * side, -q * ux, -q * uy * K, round(px - X), round(py * K - Y)); x.drawImage(im, 0, 0, n, gy - 1, -gx, -gy, n, gy - 1); x.setTransform(1, 0, 0, 1, 0, 0);
  };
  if (!S.dead) lay(Hero.art, S.x, S.y); for (const e of S.foes) if (e.look && e.look.img && !(e.drop > 0)) lay(e.look.img[0], e.x, e.y);
  /* 빛에서 멀수록 옅게, 네 단계로 */
  const cx = f.x - X, cy = f.y * K - Y, k = x.createRadialGradient(cx, 0, 0, cx, 0, f.far); for (const [q, v] of [[0, 1], [0.42, 1], [0.42, 0.82], [0.64, 0.82], [0.64, 0.56], [0.84, 0.56], [0.84, 0.28], [1, 0.28], [1, 0]]) k.addColorStop(q, `rgba(13,17,48,${v})`);
  x.globalCompositeOperation = 'source-in'; x.setTransform(1, 0, 0, K, 0, cy); x.fillStyle = k; x.fillRect(0, -cy / K, W, H / K); x.setTransform(1, 0, 0, 1, 0, 0); stain();
}

/* ---------- 번짐 ---------- */
/* 화면을 4분의 1로 줄이고 거듭 곱해 밝은 곳만 남김 → 빛의 둘레만 그 빛의 색으로 → 흐려서 키움. 원래 밝던 곳은 빼고 얹으므로 하얀 점은 늘지 않고 둘레만 밝아짐 */
const w = W / 4, h = H / 4, AIR = { at: -9, top: 0, x: 0, y: 0 }; let P = null;
const soft = (a, b) => { const c = pane(a, b), x = c.getContext('2d'); x.imageSmoothingEnabled = true; return { c, x }; }, copy = (to, im, ...a) => { to.x.globalCompositeOperation = 'copy'; to.x.drawImage(im, ...a); };
export function drawBloom() { if (STAGES.glare && !calm && lights.length) bloom(); }
function bloom() {
  const live = lights.filter(o => glowOf(o) > 0.03); if (!live.length) return; P = P || { small: soft(w, h), keep: soft(w, h), light: soft(w, h), tiny: soft(w / 2, h / 2), dust: soft(floor(w / 5), h / 5), me: soft(Hero.N / 4, Hero.N / 4) };
  const { small, keep, light, tiny, dust, me } = P, m = g.getTransform(), n = cv.width / W, s = small.x, q = keep.x, l = light.x, X = round(m.e / n), Y = round(m.f / n), sum = live.reduce((v, o) => v + glowOf(o), 0), at = (x, y) => [(x * m.a + m.e) / n / 4, (y * m.d + m.f) / n / 4];
  const spread = a => { g.save(); g.setTransform(n, 0, 0, n, 0, 0); g.imageSmoothingEnabled = true; g.globalAlpha *= a; g.globalCompositeOperation = 'screen'; g.drawImage(light.c, X - AIR.x, Y - AIR.y, W, H); g.restore(); };
  const late = busy ? 0.05 : 0.03; busy = false; if (clock >= AIR.at && clock - AIR.at < late && sum <= AIR.top) return spread(sum / AIR.top); /* 빛의 모양도 1/30초마다. 새로 켜지거나 밝아지면 곧바로 */
  Object.assign(AIR, { at: clock, top: sum, x: X, y: Y }); l.globalCompositeOperation = 'copy'; l.fillStyle = '#000'; l.fillRect(0, 0, w, h); l.globalCompositeOperation = 'lighter'; let some = false;
  for (const o of live) { const [x, y] = at(o.x, o.y * K - o.z * 0.6), R = o.halo / 4, v = glowOf(o); if (x < -R || y < -R || x > w + R || y > h + R) continue; some = true; const k = l.createRadialGradient(x, y, 0, x, y, R); for (const [p, u] of [[0, 1], [0.55, 0.7], [1, 0]]) k.addColorStop(p, `rgb(${o.c.map(i => i * v * u | 0).join()})`); l.fillStyle = k; l.fillRect(0, 0, w, h); }
  if (!some) return void (AIR.at = -9);
  copy(small, cv, 0, 0, cv.width, cv.height, 0, 0, w, h); s.globalCompositeOperation = 'multiply'; for (let i = 0; i < 2; i++) { copy(keep, small.c, 0, 0); s.drawImage(keep.c, 0, 0); }
  copy(keep, small.c, 0, 0); q.globalCompositeOperation = 'difference'; q.fillStyle = '#fff'; q.fillRect(0, 0, w, h); /* 밝던 곳을 뺄 때 씀 */ l.globalCompositeOperation = 'multiply'; l.drawImage(small.c, 0, 0); q.globalCompositeOperation = l.globalCompositeOperation = 'source-over';
  for (const b of S.shots) if (!b.mine) { const [x, y] = at(b.x, b.y * K - (b.h || 20)); for (const o of [l, q]) { o.fillStyle = '#000'; o.fillRect(floor(x) - 3, floor(y) - 3, 7, 7); } } /* 적의 탄에는 번지지 않음 */
  if (!S.dead) { const o = me.x, k = me.c.width, [x, y] = at(S.x - Hero.CX, S.y * K - Hero.GY); copy(me, Hero.art, 0, 0, k, k); o.globalCompositeOperation = 'source-in'; o.fillStyle = '#000'; o.fillRect(0, 0, k, k); q.globalAlpha = 0.85; q.drawImage(me.c, x, y); q.globalAlpha = 1; } /* 기사는 제 색으로 남김 */
  copy(tiny, light.c, 0, 0, w / 2, h / 2); copy(dust, tiny.c, 0, 0, dust.c.width, dust.c.height); copy(light, tiny.c, 0, 0, w, h); l.globalCompositeOperation = 'lighter'; l.drawImage(dust.c, 0, 0, w, h); l.drawImage(dust.c, 0, 0, w, h); l.globalCompositeOperation = 'multiply'; l.drawImage(keep.c, 0, 0); spread(1);
}
/* 처음 쓰는 그리기 방식의 멈칫함을 미리 치름. view/warm.js 가 부름 */
export function warmGlare() { add(1, S.x + 40, S.y, 0.05, BLUE); shadows(); bloom(); glareReset(); }
