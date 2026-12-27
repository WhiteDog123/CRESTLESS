import { Hero } from '../art/knight.js';
import { K, TAU, Z, g } from '../core/config.js';
import { STAGES } from '../core/stages.js';
import { S, ramming } from '../core/state.js';
import { clamp } from '../core/space.js';
import { dot, stamp, toss } from './brush.js';

function sector(r0, r1, a0, a1, c) {
  const n = 18, sy = S.y * K - Z;
  g.fillStyle = c; g.beginPath();
  for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; g.lineTo(S.x + Math.cos(a) * r1, sy + Math.sin(a) * r1 * K); }
  for (let i = n; i >= 0; i--) { const a = a0 + (a1 - a0) * i / n; g.lineTo(S.x + Math.cos(a) * r0, sy + Math.sin(a) * r0 * K); }
  g.fill();
}
/* 회복: 훑는 빛을 따라 장갑이 붙고 빛의 고리로 끝남 */
function drawHeal() {
  const t = S.t - S.healA, u = t / Hero.HEAL, X = S.x, Y = S.y * K, line = Math.round(Y + 8 - u * 84);
  const part = (img, y, h) => { g.save(); g.beginPath(); g.rect(X - 100, y, 200, h); g.clip(); stamp(img, S.x, S.y); g.restore(); };
  if (u < 1) {
    part(Hero.old, line - 200, 200); part(Hero.art, line, 200); part(Hero.tint, line - 3, 8);
    for (let i = 0; i < 34; i++) {
      const hit = 0.12 + i / 33 * 0.8, v = clamp((u - hit + 0.45) / 0.45, 0, 1); if (v <= 0 || v >= 1) continue;
      const w = i * 2.4, r = 60 * (1 - v * v);
      dot(X + Math.cos(w) * r + (toss(i, 41) - 0.5) * 20, Y + 8 - hit * 84 + Math.sin(w) * r * K, 3 + 3 * toss(i, 43), ['#ffffff', '#e6ebf7', '#6fa4f5'][i % 3], Math.min(1, v * 4));
    }
    return;
  }
  const q = (t - Hero.HEAL) / 0.45;
  stamp(Hero.art, S.x, S.y); g.globalAlpha = Math.max(0, (1 - q) * 0.6); stamp(Hero.tint, S.x, S.y); g.globalAlpha = 1;
  for (let i = 0; i < 60; i++) { const w = i * TAU / 60, r = 12 + 56 * (1 - (1 - q) * (1 - q)); dot(X + Math.cos(w) * r, Y - 2 + Math.sin(w) * r * K, 3.6 * (1 - q) + 0.8, i % 3 ? '#8feaf2' : '#ffffff', Math.max(0, 1 - q * 0.7)); }
}
/* 몸만. 색이 빠진 화면 위에 다시 그릴 때도 씀 */
export const drawBody = () => { if (S.t - S.healA < Hero.HEAL + 0.45) drawHeal(); else stamp(Hero.art, S.x, S.y); };
export function drawPlayer() {
  const cone = () => {
    const q = Math.atan2(S.dy, S.dx), j = Math.random() * 4;
    sector(38 + j, 45 + j, q - 0.8, q + 0.8, 'rgba(250,199,117,.85)'); sector(51 + j, 55 + j, q - 0.5, q + 0.5, 'rgba(250,238,218,.6)');
  };
  const on = ramming(), old = on && !STAGES.ram; if (on && !old) Math.random(); /* ram 단계에서는 fx/ram.js 의 껍질이 대신함. 옛 그림이 쓰던 난수 하나는 그대로 써서 차례를 지킴 */
  if (old && S.dy < 0) cone();
  drawBody();
  if (old && S.dy >= 0) cone();
}
