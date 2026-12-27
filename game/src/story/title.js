/* 시작 화면: 노을 진 왕궁 앞에서 올려다본 기사. 누르면 로고가 사라지고, 허리에서 발도해 멈춘 뒤 날아오름 */
import { hash, pane } from '../art/shapes.js';
import { build, handOf } from '../art/hero-model.js';
import { REST, limbs, pose } from '../art/hero-poses.js';
import { add3, cl, fast, mix, rad, rot, snap } from '../art/sprite.js';
import { H, TAU, W, calm, g } from '../core/config.js';
import { hold } from './arm.js';
import { Lens, blade } from './lens.js';
import { LOGO, mark } from './mark.js';
import { DUSK, HZ, OX, OY, VH, dith, frame, grass, palace } from './palace.js';

const HW = 560, HH = VH + OY, HX = 270, KY = -0.2;
export const GONE = 0.3, WHITE = 0.12; /* 로고가 사라지는 시간, 하얗게 번쩍이는 시간 */
const [bg, stars] = palace(DUSK);

/* ---------- 기사 ---------- */
const buf = Lens(HW, HH), art = pane(HW, HH), ac = art.getContext('2d'), BEAM = [168, 208, 255], SUN = [255, 178, 92];
const IDLE = pose(REST, { blade: 1, wing: 0.1, head: add3(REST.head, [4, 0, -14]) });
const BURST = limbs(IDLE, { ua: [168, 12, 0], fa: [176, 4, 0], th: [-10, 4, 0], sh: [-18, 3, 0], ft: [-78, 0, 0] }, { ua: [-34, 26, 0], fa: [-26, 18, 0], th: [40, 6, 0], sh: [-58, 4, 0], ft: [-70, 0, 0] }, { gun: [88, 0, 0], pel: [4, 0, 0], tor: [8, 0, 0], head: [26, 0, 0], jet: [-4, 8], wing: 0.95, flame: 1.5 });
const stance = (o, R, L, rh, rb, lh, lb) => hold(hold(limbs(IDLE, { th: R[0], sh: R[1], ft: R[2] }, { th: L[0], sh: L[1], ft: L[2] }, { wing: 0, ...o }), 'R', rh, rb), 'L', lh, lb);
const F0 = [0, 0, 0];
/* 허리 발도: 오른발이 앞 */
const HIP_LEGS = [[[66, 8, 0], [2, 6, 0], F0], [[-30, 12, 0], [-62, 8, 0], [-44, 0, 0]]];
const HIP_SET = stance({ pel: [-14, 0, -12], tor: [-30, 0, -46], head: [2, 0, -8], gun: [-8, 0, -165], jet: [-30, 4] }, ...HIP_LEGS, [6, 13, 6], [-0.6, 1, -0.2], [12, 6, 4], [1, -0.6, 0]);
const HIP_MID = stance({ pel: [-16, 0, 0], tor: [-30, 0, 0], head: [2, 0, 0], gun: [0, 0, -40], jet: [-34, 4] }, ...HIP_LEGS, [-2, 24, 10], [-1, 0, 0.3], [14, -4, 4], [1, -1, 0]);
const HIP_CUT = stance({ pel: [-18, 0, 12], tor: [-34, 0, 38], head: [10, 0, 14], gun: [8, 0, 82], jet: [-44, 6], wing: 0.12 }, [[78, 10, 0], [2, 6, 0], F0], [[-40, 12, 0], [-68, 8, 0], [-50, 0, 0]], [-25, 12, 12], [0, -0.4, 1], [12, -14, 4], [0.6, -1, 0.4]);
const S = { lit: 0.5, go: 0.92, end: 1.18, keys: [[0.06, HIP_SET, 0.14, 44], [0.5, HIP_MID, 0.035, 40], [0.535, HIP_CUT, 0.09, 34], [0.92, BURST, 0.07, 0]], shake: [0.54, 0.92], hum: [0.64, 0.92] };
export const END = S.end + WHITE;
function poseAt(t) {
  let P = IDLE, yaw = 0, was = 0;
  for (const [k, Q, d, y] of S.keys) { if (t < k) break; const u = (t - k) / d; P = mix(P, Q, snap(u)); yaw = mix(was, y, snap(u)); was = y; }
  return { ...P, yaw };
}
/* 화면에서 떠오른 높이와 늘어난 정도 */
function spot(t) { const u = Math.max(0, t - S.go - 0.03); return { up: 5200 * Math.pow(u, 1.55), sy: u > 0 ? 1 + Math.min(0.5, u * 5) : t > S.go - 0.02 ? 0.94 : 1 }; }
function saberOn(t) { const u = t - S.lit; return u < 0 ? 0 : fast(u / 0.11) * (1 + 0.2 * Math.sin(u * 36) * Math.exp(-u * 10)); }
const flare = t => t < S.lit ? 0 : Math.max(0.4 + 0.6 * Math.exp(-(t - S.lit) * 6), t > S.go ? Math.exp(-(t - S.go) * 4) : 0);
let still = -1;
function knight(t, idle) {
  if (t <= 0) { const n = Math.floor(idle * 30); if (n === still) return spot(0); still = n; } else still = -1; /* 서 있을 때는 숨만 쉬므로 1초에 30장이면 충분함 */
  const P = poseAt(t), base = 212, ghosts = [], q = spot(t), on = saberOn(t);
  if (t < 0.06) { const w = Math.sin(idle * 1.5) * (1 - t / 0.06); P.tor = add3(P.tor, [0.8 * w, 0, 0]); P.wing += 0.03 * w; }
  /* 잔상은 각도가 4도 벌어질 때마다 하나씩: 빨라도 갈라지지 않음 */
  if (on > 0.5 && (S.keys.some(k => t > k[0] && t < k[0] + k[2] + 0.06))) { let A = P, n = 0; for (let a = 0.00025; a < 0.06 && n < 90 && t - a > S.lit + 0.004; a += 0.00025) { const Q = poseAt(t - a), y = Q.yaw - P.yaw; if (Math.hypot(...Q.gun.map((v, k) => v - A.gun[k]), Q.yaw - A.yaw, ...handOf(Q).map((v, k) => (v - handOf(A)[k]) * 2)) < 4) continue; const h = handOf(Q), o = rot(h[0], h[1], rad(y)); ghosts.push({ o: [o[0], o[1], h[2]], r: [Q.gun[0], Q.gun[1], Q.gun[2] + y] }); A = Q; n++; } }
  buf.clear(); buf.add(blade(build(P, idle, true, ghosts).parts, P, on), HX, 370 / KY, rad(base + P.yaw));
  const { img, mat, area: [x0, y0, x1, y1] } = buf.finish(), D = img.data, f = flare(t); /* 칼날의 가운데는 새하얗게 */
  for (let y = Math.max(5, y0); y < Math.min(HH - 5, y1); y++) for (let x = Math.max(5, x0); x < Math.min(HW - 5, x1); x++) { const i = y * HW + x; if (mat(i) !== 'L') continue; let n = 9; for (let k = 1; k < 5 && n > 8; k++) if (mat(i - k * HW) !== 'L' || mat(i + k * HW) !== 'L' || mat(i - k) !== 'L' || mat(i + k) !== 'L') n = k; if (n > 2) { D[i * 4] = n > 3 ? 255 : 214; D[i * 4 + 1] = n > 3 ? 255 : 233; D[i * 4 + 2] = 255; } }
  for (let y = y0; y < y1; y++) for (let x = x1 - 1; x >= x0; x--) {
    const i = (y * HW + x) * 4; if (!D[i + 3] || 'LlQ'.includes(mat(y * HW + x) || '-')) continue; const r = D[i], g = D[i + 1], b = D[i + 2]; if (g > 190 && b > 250 && r < 200 || g > 160 && r < 110) continue;
    let e = 9; for (let k = 1; k < 6; k++) if (x + k >= HW || !D[i + k * 4 + 3]) { e = k; break; }
    const l = (r + g + b) / 765, lit = e < 3 ? 1 : e < 5 && dith(x, y) > 0.4 ? 0.62 : 0, c = lit ? mix(SUN, BEAM, f * 0.9).map(v => v * lit) : [15 + l * 44 + f * 16, 24 + l * 62, 46 + l * 86 + f * 12]; D[i] = c[0]; D[i + 1] = c[1]; D[i + 2] = c[2];
  }
  ac.putImageData(img, 0, 0); return q;
}

/* ---------- 한 장 ---------- */
const px = (x, y, s, c, a = 1) => { g.globalAlpha = a; g.fillStyle = c; g.fillRect(Math.round(x - s / 2), Math.round(y - s / 2), Math.ceil(s), Math.ceil(s)); g.globalAlpha = 1; };
function blast(age, big) {
  if (age < 0 || age > 0.75) return; const u = age / 0.75;
  for (let i = 0; i < 70 * big; i++) { const s = hash(i, 31) < 0.5 ? -1 : 1, d = (20 + 230 * hash(i, 32) * big) * fast(u * 1.3); px(187 + s * d, 328 - 46 * big * hash(i, 33) * Math.sin(Math.min(1, u * 1.6) * Math.PI * 0.62) * (1 - d / 330), (3 + 9 * hash(i, 34)) * (1 - u), hash(i, 35) > 0.5 ? '#e39a62' : '#84505a', 0.85 * (1 - u)); }
  g.globalAlpha = 1 - u; g.strokeStyle = '#e3f0ff'; g.lineWidth = 5 * (1 - u) + 1; g.beginPath(); g.ellipse(187, 328, 300 * big * fast(u * 1.4), 26 * big * fast(u * 1.4), 0, 0, TAU); g.stroke(); g.globalAlpha = 1;
}
function draw(t, idle) {
  let sh = 0; if (!calm) for (const k of S.shake) if (t > k && t < k + 0.24) sh = Math.max(sh, (k === S.go ? 9 : 4) * (1 - (t - k) / 0.24));
  frame(0, 0); g.drawImage(bg, -OX, -OY); if (sh) { frame(Math.round(Math.sin(t * 190) * sh), Math.round(Math.cos(t * 160) * sh)); g.drawImage(bg, -OX, -OY); }
  if (t <= 0) { const m = (idle + 3.6) % 6.5, n = Math.floor((idle + 3.6) / 6.5); if (m < 0.8) for (let i = 0; i < 26; i++) { g.globalAlpha = (1 - i / 26) * Math.sin(m / 0.8 * Math.PI); g.fillStyle = '#fff1dc'; g.fillRect(Math.round(20 + hash(n, 1) * 200 + m * 190 - i * 2), Math.round(12 + hash(n, 2) * 40 + m * 70 - i * 0.74), 1, 1); } }
  for (const [x, y, k] of stars) { g.globalAlpha = (k > 0.86 ? 0.6 + 0.35 * Math.sin(idle * (1 + k * 2) + k * 90) : 0.25 + k * 0.6) * (x > 262 && y < 122 ? 0.45 : 1); g.fillStyle = '#d5e6f5'; g.fillRect(x, y, 1, 1); } g.globalAlpha = 1;
  const q = knight(t, idle), f = flare(t), pull = t > S.hum[0] && t < S.go ? (t - S.hum[0]) / (S.go - S.hum[0]) : 0, ages = S.shake.map(k => [t - k, k === S.go ? 1 : 0.35]);
  const lean = o => {
    const dx = o.x - 187, near = Math.max(0, 1 - Math.abs(dx) / 330); let w = 2.6 + 3.4 * Math.sin(idle * 1.5 - o.x * 0.018) - Math.sign(dx) * pull * 9 * near;
    for (const [age, big] of ages) if (age > 0) w += Math.sign(dx) * 30 * big * near * Math.exp(-age * 3) * Math.min(1, age * 25); return w;
  };
  grass(-OY, HZ + 42, DUSK.grass, lean, 0.35);
  const air = t > S.go + 0.03;
  if (f && t < S.end) { const y = 215 - q.up, r = 80 + 150 * f, hp = poseAt(t), hd = handOf(hp), x = 187 + rot(hd[0], hd[1], rad(212 + hp.yaw))[0] * 3.7, k = g.createRadialGradient(x, y, 4, x, y, r); k.addColorStop(0, `rgba(130,190,255,${0.5 * f})`); k.addColorStop(1, 'rgba(130,190,255,0)'); g.globalCompositeOperation = 'lighter'; g.fillStyle = k; g.fillRect(-OX, -OY, W, H); g.globalCompositeOperation = 'source-over'; }
  /* 솟구친 자리에 남는 빛기둥 */
  if (air) { const a = Math.exp(-(t - S.go) * 5), w = 20; for (const [m, c] of [[1, 'rgba(120,180,255,.35)'], [0.55, 'rgba(190,220,255,.6)'], [0.2, '#ffffff']]) { g.globalAlpha = a; g.fillStyle = c; const ww = w * m * (0.6 + a); g.fillRect(Math.round(187 - ww / 2), -OY, Math.round(ww), 328 + OY); } g.globalAlpha = 1; for (let i = 0; i < 26; i++) { const y = (hash(i, 41) * 400 + t * 2600) % 420 - 40; g.fillStyle = 'rgba(234,243,255,.55)'; g.fillRect(Math.round(30 + hash(i, 42) * 320), Math.round(y), 1, 26 + 40 * hash(i, 43)); } }
  if (q.up < 700) { const w = HW * (2 - q.sy); g.drawImage(art, Math.round(187 - (HX / HW) * w), Math.round(330 - 370 * q.sy - q.up), Math.round(w), Math.round(HH * q.sy)); }
  for (const [age, big] of ages) blast(age, big);
  /* 힘이 모일 때 빨려드는 티끌. 기체는 떨지 않음 */
  if (pull) for (let i = 0; i < 46; i++) { const a = hash(i, 51) * Math.PI, u = (hash(i, 52) + pull * 1.5) % 1, r = (1 - u * u) * (90 + 110 * hash(i, 53)); px(187 + Math.cos(a) * r, 326 - Math.sin(a) * r * 0.55, 1 + 2 * u, i % 3 ? '#ffc98a' : '#d9e8ff', u * 0.9); }
  grass(HZ + 42, 999, DUSK.grass, lean, 0.35);
  const punch = t - S.go; if (punch >= 0 && punch < 0.035) { g.globalAlpha = 0.55; g.fillStyle = '#fff'; g.fillRect(-OX - 20, -OY - 20, W + 40, H + 40); g.globalAlpha = 1; }
  frame(0, 0); const w = cl((t - S.end) / WHITE); if (w) { g.globalAlpha = w; g.fillStyle = '#f4f8ff'; g.fillRect(-OX, -OY, W, H); g.globalAlpha = 1; }
}

/* t 발도의 시계(누르기 전은 0, 누른 뒤 -GONE부터), idle 흐른 시간 */
export function title(t, idle) {
  draw(Math.max(0, t), idle); const a = cl(-t / GONE); if (a || !t) { g.globalAlpha = t ? a : 1; g.drawImage(mark, LOGO.x, LOGO.y); }
  frame(0, 0);
  g.globalAlpha = 1; g.translate(-OX, -OY); /* 뒤에 그리는 것은 게임 화면의 좌표를 씀 */
}
export { draw as scenery };
