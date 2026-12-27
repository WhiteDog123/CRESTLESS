/* 엔딩: 시작 화면과 같은 자리의 새벽. 혼자 선 기사에게 아이가 걸어와, 서로를 본 뒤 나란히 왕궁을 바라보고 로고가 떠오름
   */
import { pane } from '../art/shapes.js';
import { build } from '../art/hero-model.js';
import { REST, pose } from '../art/hero-poses.js';
import { add3, cl, mix, rad, rgb, smooth } from '../art/sprite.js';
import { H, TAU, W, g } from '../core/config.js';
import { Lens, blade } from './lens.js';
import { LOGO, mark } from './mark.js';
import { DAWN, HZ, OX, OY, VH, dith, frame, grass, palace } from './palace.js';

const HW = 560, HH = VH + OY, HX = 270, KY = -0.2, [bg, stars] = palace(DAWN);

/* ---------- 기사: 해가 왼쪽에 있어 왼쪽 가장자리만 빛남 ---------- */
const buf = Lens(HW, HH), art = pane(HW, HH); let was = '';
function knight(turn, idle) {
  const now = Math.floor(idle * 30) + ':' + turn; if (now === was) return; was = now; /* 1초에 30장 */
  const w = Math.sin(idle * 1.5), P = pose(REST, { blade: 1, wing: 0.1 + 0.03 * Math.sin(idle * 1.1), tor: add3(REST.tor, [0.8 * w, 0, 6 * turn]), head: mix(add3(REST.head, [4 - w * 0.6, 0, -14]), [-30, 0, 62], turn) });
  buf.clear(); buf.add(blade(build(P, idle, true, null).parts, P, 0), HX, 370 / KY, rad(212)); const { img, area: [x0, y0, x1, y1] } = buf.finish(), D = img.data;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const i = (y * HW + x) * 4; if (!D[i + 3]) continue; const r = D[i], q = D[i + 1], b = D[i + 2]; if (q > 220 && r < 200) continue;
    let e = 9; for (let k = 1; k < 6; k++) if (x - k < 0 || !D[i - k * 4 + 3]) { e = k; break; }
    const l = (r + q + b) / 765, lit = e < 3 ? 1 : e < 5 && dith(x, y) > 0.4 ? 0.7 : 0, c = lit ? [255 * lit, 214 * lit, 160 * lit] : [20 + l * 58, 30 + l * 74, 58 + l * 96]; D[i] = c[0]; D[i + 1] = c[1]; D[i + 2] = c[2];
  }
  art.getContext('2d').putImageData(img, 0, 0);
}
/* ---------- 아이 ---------- */
/* 아이: 둥근 선으로 그린 뒤 정해진 색의 점으로 바꿈. 발밑이 (55, 92), 키 약 66 */
const KW = 110, KH = 100, kart = pane(KW, KH);
const KID = { hair: '#3a2438', hairL: '#5b3748', skin: '#d99a86', skinD: '#a96a6c', coat: '#a8484e', coatD: '#77323f', scarf: '#8fb7bd', scarfD: '#54788c', leg: '#43324a', legD: '#2f2338', boot: '#2a1f30' }, KPAL = Object.values(KID).map(rgb);
function child(ph, amp, side, see, idle) {
  const x = kart.getContext('2d', { willReadFrequently: true }), C = KID; x.clearRect(0, 0, KW, KH); x.lineCap = x.lineJoin = 'round';
  const br = Math.sin(idle * 2) * 0.5 * (1 - amp), bob = Math.abs(Math.cos(ph)) * 1.6 * amp, wind = Math.sin(idle * 3.1), wind2 = Math.sin(idle * 3.1 - 1.3);
  const line = (c, w, p) => { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.moveTo(p[0][0], p[0][1]); if (p.length === 3) x.quadraticCurveTo(p[1][0], p[1][1], p[2][0], p[2][1]); else x.lineTo(p[1][0], p[1][1]); x.stroke(); };
  const oval = (c, X, Y, a, b2, r = 0) => { x.fillStyle = c; x.beginPath(); x.ellipse(X, Y, a, b2, r, 0, TAU); x.fill(); };
  x.save(); x.translate(55, 92); const y = -bob;
  /* 다리 */
  for (const s of [-1, 1]) {
    const w = s * Math.sin(ph) * amp, up = Math.max(0, s * Math.cos(ph)) * amp, c = s < 0 ? C.legD : C.leg;
    const hx = side ? 0 : s * 3.2, fx = side ? w * 9.5 + 0.5 : s * 3.5, fy = -3 - up * 5; line(c, 5, [[hx, -21 + y], [(hx + fx) / 2 + (side ? 2 + up * 4 : 0), -12 + y], [fx - (side ? up * 2 : 0), fy - 1.5]]);
    x.save(); x.translate(fx - (side ? up * 2 : 0), fy); x.rotate(side ? up * 0.6 - Math.max(0, w) * 0.25 : 0); oval(C.boot, side ? 1.8 : 0, 0.6, side ? 4.3 : 3, 2.6); oval(C.boot, 0, -1.6, 2.8, 3); x.restore();
  }
  const arm = s => { const w = -s * Math.sin(ph) * amp, X = side ? 0 : s * 5, hx = side ? w * 9 + 1 : s * 9.2, hy = -24 + y + Math.abs(w) * -1.5 + br; line(s < 0 ? C.coatD : C.coat, 4.6, [[X, -39 + y], [side ? w * 3 - 1 : s * 9, -31 + y], [hx, hy]]); oval(s < 0 ? C.skinD : C.skin, hx + (side ? w * 0.8 : 0), hy + 2.4, 2, 2.1); };
  if (side) arm(-1); else { arm(-1); arm(1); }
  /* 아래로 퍼지는 외투 */
  const coat = () => { const f = wind * 0.7, a = side ? 6.6 : 8, h = side ? 4 : 5; x.beginPath(); x.moveTo(-h, -41 + y); x.quadraticCurveTo(0, -44.5 + y, h, -41 + y); x.quadraticCurveTo(a - 0.6, -31 + y, a + 0.8 + f, -20 + y); x.quadraticCurveTo(f, -16.6 + y, -a + f * 0.5, -19.4 + y); x.quadraticCurveTo(-a + 0.8, -31 + y, -h, -41 + y); x.closePath(); };
  coat(); x.fillStyle = C.coat; x.fill(); x.save(); coat(); x.clip(); oval(C.coatD, 9, -26 + y, 7.4, 17, -0.12); if (!side) line(C.coatD, 1, [[-0.5, -32 + y], [-0.8, -18 + y]]); x.restore();
  if (side) arm(1);
  /* 목도리 */
  const tail = (c, w, dy) => { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.moveTo(side ? -2 : 2, -42 + y); x.bezierCurveTo(7, -45 + y + dy, 10, -37 + wind * 2.6 + y + dy, 17, -42 + wind2 * 3.4 + y + dy); x.stroke(); };
  const wrap = () => { tail(C.scarfD, 3.4, 1.4); tail(C.scarf, 2.4, 0); oval(C.scarfD, 0.6, -41.6 + y, side ? 5.4 : 6.2, 3.4); oval(C.scarf, 0, -42.4 + y, side ? 5 : 5.8, 2.7); };
  if (!side) wrap();
  /* 머리: 옆모습이거나 뒷모습 */
  x.translate(side ? 1.2 : 0, -52.5 + y + br * 0.6);
  if (side || see) {
    if (!side) { x.scale(-1, 1); x.rotate(-0.42); }
    oval(C.skin, 1.6, 1, 7.4, 7.4); oval(C.skin, 8.4, 2.4, 1.5, 1.3); oval(C.skinD, 2.6, 6.4, 4.6, 1.9);
    x.fillStyle = C.hair; x.beginPath(); x.moveTo(8.6, -2.6); x.quadraticCurveTo(8, -10.4, -0.6, -10.6); x.quadraticCurveTo(-10.6, -9.8, -10.2, 0); x.quadraticCurveTo(-10.2, 5, -7.4, 8.6); x.quadraticCurveTo(-4.6, 8, -2.6, 5.4); x.quadraticCurveTo(-1.6, 2, 0.8, 1.6); x.quadraticCurveTo(3, -1.8, 5.2, -3.4); x.quadraticCurveTo(7, -2, 8.6, -2.6); x.fill();
    oval(C.skinD, -0.4, 2.8, 1.5, 2); line(C.hairL, 1.3, [[-6.6, -5], [-3, -8.6], [2, -8.2]]); line(C.hair, 1.6, [[-3, -9.6], [-5, -12], [-7.6 + wind * 0.6, -12.2]]);
  } else {
    oval(C.skinD, 8, 1.8, 1.8, 2.3); oval(C.hair, 0, -0.6, 9, 9.8); x.fillStyle = C.hair; x.beginPath(); x.moveTo(-8.6, 1); x.quadraticCurveTo(-8, 8, -5, 9.6); x.lineTo(-2.6, 8); x.lineTo(0.4, 10.4); x.lineTo(3, 8); x.lineTo(5.6, 9); x.quadraticCurveTo(8.4, 6, 8.6, 0); x.fill();
    line(C.hairL, 1.3, [[-6.4, -2], [-5.4, -7.4], [-0.6, -8]]); line(C.hairL, 1, [[0.4, -7], [3, -2], [2.4, 3]]); line(C.hair, 1.6, [[0.6, -9.6], [2.4, -12.4], [5 + wind * 0.8, -12]]);
  }
  x.restore(); x.save(); x.translate(55, 92); if (side) wrap(); x.restore();
  const I = x.getImageData(0, 0, KW, KH), D = I.data;
  for (let i = 0; i < D.length; i += 4) { if (D[i + 3] < 128) { D[i + 3] = 0; continue; } let q = KPAL[0], m = 1e9; for (const p of KPAL) { const d = (p[0] - D[i]) ** 2 + (p[1] - D[i + 1]) ** 2 + (p[2] - D[i + 2]) ** 2; if (d < m) { m = d; q = p; } } D[i] = q[0]; D[i + 1] = q[1]; D[i + 2] = q[2]; D[i + 3] = 255; }
  for (let v = 0; v < KH; v++) for (let u = KW - 1; u > 0; u--) { const i = (v * KW + u) * 4; if (D[i + 3] && !D[i - 1]) { D[i] = 255; D[i + 1] = 214; D[i + 2] = 160; } }
  x.putImageData(I, 0, 0);
}

/* ---------- 한 장. 혼자 1.4초 → 걸어옴 → 서로 봄 → 함께 왕궁을 봄 → 로고 ---------- */
export const T = { in: 1.4, stop: 7, look: 7.5, back: 9.3, logo: 10.8, end: 12.2 }, STEP = 6.3 * Math.PI; /* STEP: 한 걸음의 거리 */
const X0 = -42, X1 = 299, beat = (t, a, b, d = 0.45) => smooth((t - a) / d) * (1 - smooth((t - b) / d));
const walk = t => { const u = cl((t - T.in) / (T.stop - T.in)); return [u, X0 + (X1 - X0) * (u < 0.86 ? u / 0.93 : 1 - (1 - u) ** 2 / (0.93 * 0.28))]; };
export const steps = t => Math.floor((walk(t)[1] - X0) / STEP); /* 그때까지 걸은 걸음 */
export function dawn(t, idle) {
  frame(0, 0); g.drawImage(bg, -OX, -OY); const dusk = 1 - smooth(t / 9), lean = o => 2.6 + 3.4 * Math.sin(idle * 1.2 - o.x * 0.018) + Math.sin(idle * 2.6 + o.k * 20) * 0.7;
  g.fillStyle = '#ffffff'; for (const [x, y, k] of stars) { g.globalAlpha = (0.12 + 0.5 * dusk) * (0.4 + 0.6 * k) * (y < 90 ? 1 : 0.4); g.fillRect(x, y, 1, 1); }
  g.globalAlpha = 0.5 * dusk; g.fillStyle = '#141b40'; g.fillRect(-OX, -OY, W, H); g.globalAlpha = 1;
  const see = beat(t, T.look, T.back), [u, x] = walk(t), amp = u > 0 && u < 1 ? Math.min(1, (1 - u) / 0.1, u * 30) : 0;
  knight(see, idle); grass(-OY, HZ + 42, DAWN.grass, lean); g.drawImage(art, 187 - HX, -OY); grass(HZ + 42, HZ + 50, DAWN.grass, lean);
  if (t > T.in) { child((x - X0) / 6.3, amp, t < T.stop + 0.12, see > 0.5, idle); g.drawImage(kart, Math.round(x - 55), 246); }
  grass(HZ + 50, 999, DAWN.grass, lean);
  const a = smooth((t - T.logo) / 1.3); if (a) { g.globalAlpha = a; g.drawImage(mark, LOGO.x, LOGO.y); g.globalAlpha = 1; }
  g.translate(-OX, -OY); /* 뒤에 그리는 것은 게임 화면의 좌표를 씀 */
}
