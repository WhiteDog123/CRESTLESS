/* 어두운 화면의 방패 C를 빔 사벨이 베어 로고가 되는 장면. 빛이 어둠을 통째로 가르고, 갈라진 틈으로 노을과 글자가 드러남
   cut(t, idle)는 누른 뒤 t초의 그림. */
import { cl } from '../art/sprite.js';
import { H, W, g } from '../core/config.js';
import { hash, pane } from '../art/shapes.js';
import { LOGO, logoPic } from './mark.js';
import { OX, OY, frame } from './palace.js';
import { scenery } from './title.js';

const { sin, max, min, floor, round, abs, exp } = Math, ease = u => (u = cl(u), u * u * (3 - 2 * u)), out = u => 1 - (1 - cl(u)) ** 3;
const DARK = '#07080f', SPLIT = LOGO.edge, NEAR = 13;
/* ---------- 로고: 베이기 전, 벌어지는 중, 완성 ---------- */
export const PICS = [0, 1, 2, 3].map(n => logoPic(n)), tinted = (img, c) => { const p = pane(LOGO.w, LOGO.h), x = p.getContext('2d'); x.drawImage(img, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = c; x.fillRect(0, 0, LOGO.w, LOGO.h); return p; };
const WHITE = PICS.map(p => tinted(p, '#ffffff')), BLUE = PICS.map(p => tinted(p, '#8fc8ff'));
export const cutAt = x => LOGO.y + LOGO.from + (LOGO.to - LOGO.from) * (x - LOGO.x) / LOGO.w; /* 베인 선의 높이. 로고 밖으로도 이어짐 */
const piece = (img, x, y, w, h) => { if (w > 0 && h > 0) g.drawImage(img, x, y, w, h, LOGO.x + x, LOGO.y + y, w, h); };
export const base = (gap = 0) => piece(PICS[gap], NEAR, 0, SPLIT - NEAR - 3, LOGO.h); /* 어둠 속의 C */
/* 빛이 지나간 자리의 글자. when(x): 그 자리를 지나간 때. 막 지나간 곳은 하얗게 달아 있다가 식음 */
export function heated(t, gap, when, half = 0) {
  for (let x = 0; x < LOGO.w; x += 5) {
    const age = t - when(LOGO.x + x); if (age < 0 && x >= SPLIT) continue; const heat = age < 0 ? 0 : exp(-age * 4.2), line = round(cutAt(LOGO.x + x) - LOGO.y), [y, h] = half < 0 ? [0, line] : half > 0 ? [line, LOGO.h - line] : [0, LOGO.h];
    if (x < NEAR && !gap) continue; piece(PICS[gap], x, y, 5, h);
    if (heat > 0.03) { g.globalAlpha = min(1, heat * 1.3); piece(BLUE[gap], x, y, 5, h); g.globalAlpha = heat * heat; piece(WHITE[gap], x, y, 5, h); g.globalAlpha = 1; }
  }
}

/* ---------- 빛 ---------- */
export const dark = a => { if (a > 0) { g.globalAlpha = a; g.fillStyle = DARK; g.fillRect(-OX, -OY, W, H); g.globalAlpha = 1; } };
export const bloom = (x, y, r, a, c = '110,175,255') => { if (a <= 0.01) return; const k = g.createRadialGradient(x, y, 0, x, y, r); k.addColorStop(0, `rgba(${c},${a})`); k.addColorStop(1, `rgba(${c},0)`); g.globalCompositeOperation = 'lighter'; g.fillStyle = k; g.fillRect(x - r, y - r, 2 * r, 2 * r); g.globalCompositeOperation = 'source-over'; };
/* 곧은 칼자국: from에서 to까지, 가운데가 가장 굵고 끝은 뾰족함. 바깥부터 파랑, 하늘, 흰색 */
export function streak(from, to, wide) {
  if (to - from < 2) return;
  for (const [k, c] of [[1, '#2f6fd6'], [0.68, '#8fc8ff'], [0.36, '#ffffff']]) { g.fillStyle = c; for (let x = floor(from); x < to; x += 2) { const u = (x - from) / (to - from), w = round(wide * k * min(1, (1 - u) * 14) * u ** 0.7); if (w > 0) g.fillRect(x, round(cutAt(x) - w / 2), 2, w); } }
}
/* 베인 선에 남은 빛 */
export const seam = (a, w = 1, from = -OX, to = W - OX) => { if (a <= 0) return; g.globalAlpha = a; for (let x = floor(from); x < to; x += 2) { g.fillStyle = w > 1 ? '#8fc8ff' : '#d8ebff'; g.fillRect(x, round(cutAt(x)) - floor(w / 2), 2, w); if (w > 2) { g.fillStyle = '#ffffff'; g.fillRect(x, round(cutAt(x)), 2, 1); } } g.globalAlpha = 1; };
/* 틈에서 새는 노을빛: 벤 선을 따라 고르게 */
function leak(a, r) { g.save(); g.transform(1, (LOGO.to - LOGO.from) / LOGO.w, 0, 1, 0, cutAt(0)); const k = g.createLinearGradient(0, -r, 0, r); for (const [p, v] of [[0, 0], [0.35, 0.3], [0.5, 1], [0.65, 0.3], [1, 0]]) k.addColorStop(p, `rgba(255,160,80,${a * v})`); g.globalCompositeOperation = 'lighter'; g.fillStyle = k; g.fillRect(-OX, -r, W, 2 * r); g.restore(); }
/* 불꽃: 벤 자리에서 튀어 떨어지며 식음. when(x): 튀는 때 */
export function sparks(t, n, from, to, when, seed, power = 1) {
  for (let i = 0; i < n; i++) {
    const x0 = from + (to - from) * hash(i, seed), age = t - when(x0), life = 0.25 + 0.6 * hash(i, seed + 1); if (age < 0 || age > life) continue;
    const u = age / life, vx = (90 + 260 * hash(i, seed + 2)) * power * sin(1 + i), vy = -170 * hash(i, seed + 3) * power, x = x0 + vx * age * (1 - u * 0.4), y = cutAt(x0) + vy * age + 330 * age * age, s = hash(i, seed + 4) > 0.7 && u < 0.5 ? 2 : 1;
    g.fillStyle = u < 0.25 ? '#ffffff' : u < 0.6 ? '#a9d4ff' : '#4a94f0'; g.globalAlpha = 1 - u * u; g.fillRect(round(x), round(y), s, s); g.fillRect(round(x - vx * 0.012), round(y - (vy + 660 * age) * 0.012), 1, 1);
  }
  g.globalAlpha = 1;
}
export const gapAt = (t, t0) => t < t0 ? 0 : min(3, 1 + floor((t - t0) / 0.022));

/* ---------- 장면 ---------- */
const S2 = 0.16, L2 = 0.09; /* 칼날이 지나가기 시작하는 때, 화면을 가로지르는 시간 */
export const SWING = S2 - 0.03, OPEN = 0.62, END = 2.6; /* 휘두르는 소리, 어둠이 갈라지는 때, 다음 클릭을 받는 때 */
/* 베기 전: 어둠 속의 C. 본게임은 여기에 새어 나오는 노을을 더한 crack.js 를 씀 */
export const shield = () => { frame(0, 0); dark(1); base(); };
export function cut(t, idle) {
  const u = t - OPEN, far = u < 0 ? 0 : 5 * out(u / 0.07) + 720 * ease((u - 0.16) / 1.25) ** 1.35, when = x => S2 + L2 * (x + OX) / W, gap = gapAt(t, OPEN), wide = far > 0;
  if (wide) scenery(0, idle); frame(0, 0); if (!wide) dark(1);
  if (wide) for (const s of [-1, 1]) { /* 위아래의 어둠 */
    g.save(); g.beginPath(); const y0 = cutAt(-OX) + s * far / 2, y1 = cutAt(W - OX) + s * far / 2, E = s < 0 ? -OY - 9 : H; g.moveTo(-OX, E); g.lineTo(-OX, y0); g.lineTo(W - OX, y1); g.lineTo(W - OX, E); g.closePath(); g.fillStyle = DARK; g.fill(); g.restore();
    const glow = cl(1.15 - u * 0.75); if (glow > 0) for (let x = -OX; x < W - OX; x += 2) { const y = round(cutAt(x) + s * far / 2); g.globalAlpha = glow; g.fillStyle = '#ffffff'; g.fillRect(x, y, 2, 1); g.fillStyle = '#6fb2ff'; g.fillRect(x, y + s, 2, 1 + (u < 0.3 ? 1 : 0)); g.globalAlpha = 1; }
  }
  /* 글자: 열린 틈 안에서만 보이고, C는 처음부터 보임 */
  if (wide) { g.save(); g.beginPath(); const h = far / 2; g.moveTo(-OX, cutAt(-OX) - h); g.lineTo(W - OX, cutAt(W - OX) - h); g.lineTo(W - OX, cutAt(W - OX) + h); g.lineTo(-OX, cutAt(-OX) + h); g.closePath(); g.clip(); heated(t, gap, x => OPEN + 0.1 + abs(x - LOGO.x - LOGO.w / 2) / 2600); g.restore(); }
  base(gap); if (gap === 3 && u < 0.4) { g.globalAlpha = exp(-u * 7); piece(WHITE[3], NEAR, 0, SPLIT - NEAR - 3, LOGO.h); g.globalAlpha = 1; }
  const v = t - S2, head = -OX + W * cl(v / L2); if (v > 0 && v < 0.2) { streak(-OX + W * ease((v - 0.05) / 0.15), head, 16); bloom(head, cutAt(head), 130, 0.6 * (1 - v / 0.2)); }
  if (v > L2 && !wide) seam(1, 1 + (t > OPEN - 0.06 ? 1 : 0)); if (wide && u < 0.35) leak(0.5 * (1 - u / 0.35), 26 + far);
  sparks(t, 60, -OX, W - OX, when, 31, 1); sparks(t, 90, -OX, W - OX, () => OPEN, 41, 1.3);
  g.globalAlpha = 1; g.translate(-OX, -OY); /* 뒤에 그리는 것은 게임 화면의 좌표를 씀 */
}
