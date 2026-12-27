/* 보스의 최후에서 새벽으로: 창이 꽂히면 구름 한가운데가 열리고, 빛기둥이 창 위로 내려와 뜰을 하얗게 채움
   보스가 터지는 순간 조작을 거두고, 게임의 규칙은 그대로 돌리면서 기사의 시선, 카메라, 구름만 옮김 */
import { cl, smooth } from '../art/sprite.js';
import { pane } from '../art/shapes.js';
import { H, K, MH, MW, TAU, VH, W, Z, g } from '../core/config.js';
import { LAYERS } from '../core/registry.js';
import { clamp, diff } from '../core/space.js';
import { EDGE, ROCKS, S, gap } from '../core/state.js';
import { over } from '../view/depth.js';
import { sky } from '../view/sky.js';

const { abs, cos, exp, floor, hypot, max, min, round, sin } = Math, lerp = (a, b, u) => a + (b - a) * u, out = u => 1 - (1 - cl(u)) ** 3;
const STUCK = 1.35, FULL = 4.3; /* 창이 꽂히는 때(터진 뒤), 화면이 하얗게 차는 때(꽂힌 뒤) */
export const DONE = FULL + 0.25, SONG = FULL - 1.2, BACK = 1; /* 새벽으로 넘어가는 때, 새벽의 음악이 시작되는 때, 새벽의 시계가 0보다 이만큼 앞에서 시작함 */
const AWAY = 200, CLEAR = 1.5, HIDE = ['hud', 'arrows', 'cursor']; /* 기사와 창의 거리, 흰빛이 걷히는 시간 */

/* ---------- 그림 ---------- */
const veil = pane(W, H), v = veil.getContext('2d');
const wash = (c, a) => { if (a <= 0) return; g.save(); g.globalAlpha = a; g.fillStyle = c; g.fillRect(0, 0, W, H); g.restore(); };
function glow(mode, x, y, r, c, a) {
  if (a <= 0 || r <= 1) return; const k = g.createRadialGradient(x, y, 0, x, y, r); for (const [p, q] of [[0, 1], [0.55, 0.45], [1, 0]]) k.addColorStop(p, `rgba(${c},${a * q})`);
  g.save(); g.globalCompositeOperation = mode; g.fillStyle = k; g.fillRect(0, 0, W, H); g.restore();
}
/* 구름 그늘. 빛이 드는 타원의 가장자리는 세 단으로 옅어짐 */
function shade(a, x, y, r) {
  if (a <= 0) return; v.globalCompositeOperation = 'source-over'; v.clearRect(0, 0, W, H); v.fillStyle = 'rgb(16,22,50)'; v.fillRect(0, 0, W, H); v.globalCompositeOperation = 'destination-out';
  for (const [d, q] of [[26, 0.34], [13, 0.5], [0, 1]]) { const R = max(0.01, r - d); v.globalAlpha = q; v.beginPath(); v.ellipse(x, y, R, R * 0.6, 0, 0, TAU); v.fill(); }
  v.globalAlpha = 1; g.save(); g.globalAlpha = a; g.drawImage(veil, 0, 0); g.restore();
}
/* 빛기둥. 왼쪽 위에서 비스듬히 창으로 내려옴 */
function beam(x, y, r, a) {
  if (a <= 0) return; const k = g.createLinearGradient(0, 0, 0, y); k.addColorStop(0, `rgba(255,238,200,${a})`); k.addColorStop(1, `rgba(255,226,170,${a * 0.35})`); g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = k; g.beginPath();
  for (const [X, Y] of [[x - 96 - r * 0.42, -4], [x - 96 + r * 0.42, -4], [x + r, y], [x - r, y]]) g.lineTo(X, Y); g.fill(); g.restore();
}
/* 빛 속을 떠다니는 티끌 */
function motes(c, a, inside) {
  g.save(); g.fillStyle = '#fff4d8';
  for (let i = 0; i < 70; i++) { const q = sin(i * 91.7) * 43758.5, r = q - floor(q), x = (i * 97.3 + c * (8 + 14 * r)) % W, y = (i * 53.9 + 400 - c * (6 + 10 * r)) % H, s = r > 0.7 ? 2 : 1; if (!inside(x, y)) continue; g.globalAlpha = a * (0.35 + 0.65 * abs(sin(c * 2 + i))); g.fillRect(round(x), round(y), s, s); }
  g.restore();
}
/* c: 창이 꽂힌 뒤의 시간. x, y: 화면 위의 창 자리 */
function paint(c, x, y) {
  const r = c < 0.7 ? 0 : 16 + 70 * out((c - 0.7) / 0.7) + 720 * smooth((c - 1.9) / 2.1) ** 1.4, k = min(r, 330), a = smooth((c - 0.7) / 0.35), w = smooth((c - 2.7) / 1.6);
  shade(0.52 * (1 - smooth((c - 2.6) / 1.4)) * smooth(c / 0.6 + 0.4), x, y + 4, r);
  for (const [q, b] of [[1, 0.2], [0.66, 0.16], [0.34, 0.14]]) beam(x, y + 4, k * q, a * b);
  glow('soft-light', x, y, r * 1.1, '255,226,160', 0.8 * a); motes(c, a, (X, Y) => hypot(X - x + (y - Y) * 0.3, max(0, Y - y) * 1.6) < k * 0.9);
  glow('source-over', x, y, 60 + 900 * w, '255,250,234', 1.6 * w); wash('#fffaea', smooth((c - 3.5) / 0.75));
}
/* 새벽 위에 남은 흰빛이 걷힘. t: 새벽의 시계 */
export const lift = t => wash('#fffaea', 1 - smooth((t + BACK) / CLEAR));

/* ---------- 진행 ---------- */
let kept = null; const me = { cx: 0, cy: 0, face: 0, storm: 1 };
/* 창과 기사가 늘 한 화면에 들어오게, 창은 터진 보스 쪽으로 기사에게서 AWAY 만큼 떨어진 빈 땅에 꽂힘. 막혔으면 옆으로 조금씩 돌려 찾음 */
function aside(o) {
  const a = Math.atan2(o.y0 - S.y, o.x0 - S.x);
  for (let i = 0; i < 48; i++) for (const r of [AWAY, AWAY - 40, AWAY + 40]) {
    const q = a + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * TAU / 48, x = S.x + cos(q) * r, y = S.y + sin(q) * r;
    if (x > EDGE.x0 + 20 && x < EDGE.x1 - 20 && y > EDGE.y0 + 60 && y < EDGE.y1 - 20 && ROCKS.every(b => gap(b, x, y) > 14)) { o.x1 = x; o.y1 = y; return; }
  }
}
export const light = {
  get c() { return S.spear.t - STUCK; },
  /* 보스를 이긴 뒤에는 남은 탄에 쓰러지지 않음. 되돌릴 수 있던 치명타도 없던 일이 됨 */
  guard() { if (S.dead || !S.foes.some(e => e.state === 'die')) return; S.shots = S.shots.filter(b => b.mine); if (S.late) S.late.kill = false; S.hp = max(1, S.hp); },
  /* 처음 그릴 때 멈칫하는 것을 어두운 첫 화면에서 치름 */
  warm() { for (const c of [0.5, 0.8, 1.5, 2.5, 2.8, 3.8]) paint(c, 400, 200); },
  begin() {
    S.late = null; S.hp = max(1, S.hp); S.shots = []; S.hold = true; S.keys.clear(); S.rmb = false; aside(S.spear);
    Object.assign(me, { cx: S.cx, cy: S.cy, face: S.face, storm: sky.storm }); kept = Object.fromEntries(HIDE.map(k => [k, LAYERS.screen[k]])); for (const k of HIDE) LAYERS.screen[k] = () => {};
    const { paused } = LAYERS.screen; delete LAYERS.screen.paused; Object.assign(LAYERS.screen, { ending: () => { if (light.c >= 0) paint(light.c, S.spear.x - S.cx, S.spear.y * K - Z - S.cy); }, paused }); /* 멈춘 표시는 빛보다 위에 */
  },
  /* 규칙이 돌기 전: 조작을 막고 창을 바라보게 함 */
  before(dt) {
    S.inv = max(S.inv, 0.5); S.lmb = 0; const o = S.spear; me.face += diff(Math.atan2(o.y - S.y || 0, o.x - S.x || 0), me.face) * (1 - exp(-7 * dt));
    S.mx = S.x + cos(me.face) * 120 - S.cx; S.my = (S.y + sin(me.face) * 120) * K - Z - S.cy; S.moved = 0;
  },
  /* 규칙이 돈 뒤: 카메라는 기사와 창의 가운데로, 구름은 창이 꽂힌 뒤부터 걷힘 */
  after() {
    const o = S.spear, u = smooth(o.t / (STUCK + 1)); S.fx = (S.x + o.x1) / 2; S.fy = ((S.y + o.y1) / 2 * K - 190 + VH / 2) / K; S.ox = S.oy = 0;
    S.cx = lerp(me.cx, clamp(S.fx - W / 2, 0, MW - W), u); S.cy = lerp(me.cy, over(clamp(S.fy * K - Z - VH / 2, 0, MH * K - VH)), u);
    sky.storm = me.storm * (1 - smooth((light.c - 1) / 2.6));
  },
  drop() { if (!kept) return; delete LAYERS.screen.ending; Object.assign(LAYERS.screen, kept); kept = null; S.hold = false; },
};
