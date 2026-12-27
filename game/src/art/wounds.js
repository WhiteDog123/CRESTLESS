/* 맞은 적의 몸: 맞은 쪽으로 꺾였다가 돌아오는 자세(flex)와, 부서질 때까지 남는 상처(scar). 언제 무엇으로 맞았는지는 fx/impact.js 가 정함
   상처는 몸의 좌표에 붙어 몸과 함께 돌고 기울며, 몸이 돌아서서 가려지면 보이지 않음 */
import { KY, KZ, at, cl, rad } from './sprite.js';
import { cos, hash, sin } from './shapes.js';
import { INK, drawHoles, place } from './holes.js';
const { max, min, floor, round, abs, atan2, exp, sign, sqrt } = Math, SIZE = 0.93;

/* ---------- 꺾이는 몸 ---------- */
/* 때린 순간 이미 꺾여 있고(멈춤 동안 그 자세로 보임), 버틴 뒤 출렁이며 돌아옴. t 맞은 뒤의 초 */
export const LAST = 0.62, wave = t => t < 0.05 ? 0.72 + 0.28 * max(0, t) / 0.05 : t < 0.09 ? 1 : exp(-(t - 0.09) * 7.5) * cos((t - 0.09) * 15);
/* 속성마다: 꺾이는 각(라디안), 밀리는 거리, 비틀리는 각 */
const HOW = { cut: [0.42, 5, 0.6], shot: [0.3, 4, 0.12], blunt: [0.52, 7, 0] }, FOOT = 22;
/* 발은 땅에 박혀 있고 위쪽일수록 밀림. 충격은 앞발이 들림 */
function bent({ what, ang, way, v }, yaw) {
  const a = ang - yaw, c = cos(a), s = sin(a), [lean, shift, twist] = HOW[what], lift = what === 'blunt', E = FOOT * (sign(v) || 1);
  return ([x, y, z]) => {
    let u = x * c + y * s; const d = y * c - x * s, w = lift ? 1 : cl(z / 30) ** 1.2, q = lean * v * w, C = cos(q), N = sin(q);
    if (lift) { const p = u - E; u = p * C + z * N + E; z = max(0, z * C - p * N); } else { u += N * z; z *= C; } u += shift * v * w;
    x = u * c - d * s; y = u * s + d * c; if (!twist) return [x, y, z]; const T = twist * v * way * w; return [x * cos(T) - y * sin(T), x * sin(T) + y * cos(T), z];
  };
}
/* 마지막으로 그린 부품이 몸통. 떨어져 움직이는 것(loose)은 뺌 */
const trunk = parts => { let i = parts.length - 1; while (i && parts[i].loose) i--; return parts[i]; };
/* hit { what, ang, way, v 꺾인 정도 }, sag { a, by } 충격을 받아 기운 채로 남은 몸. a 는 몸의 좌표 */
export function flex(parts, yaw, { hit, sag }) {
  if (sag) { const f = trunk(parts).f, a = sag.a + rad(f.r[2]), c = cos(a), s = sin(a); parts = parts.map(p => ({ ...p, fin: v => { const [x, y, z] = p.fin(v), w = sag.by * cl(z / 20) * z; return [x + c * w, y + s * w, z - w * 0.15]; } })); }
  if (hit) { const f = bent(hit, yaw); parts = parts.map(p => ({ ...p, fin: v => f(p.fin(v)) })); } return parts;
}

/* ---------- 상처의 자리 ---------- */
/* 부품의 좌표를 그림의 점으로 옮김. 상처는 맞은 부품의 묶음(hub)에 붙음. 이름이 없는 부품은 모두 몸통. to { n 그림의 크기, cx, gy } */
function viewOf({ f, fin }, mid, yaw, { cx, gy }) {
  const spin = yaw + rad(f.r[2]), c = cos(yaw), s = sin(yaw), C = cos(-spin), N = sin(-spin);
  const world = p => { const v = fin(at(f, p)); return [(v[0] * c - v[1] * s) * SIZE, (v[0] * s + v[1] * c) * SIZE, v[2] * SIZE]; }, flat = ([x, y, z]) => [cx + x, gy + y * KY - z * KZ, y * KZ + z * KY + gy / KY * KZ];
  const from = p => world([mid[0] + p[0], mid[1] + p[1], mid[2] + p[2]]), see = p => flat(from(p));
  return { from, see, look: p => flat(world(p)), turn: v => [v[0] * C - v[1] * N, v[0] * N + v[1] * C, v[2]], up: p => { const [x, y] = see(p), [X, Y] = see([p[0], p[1], p[2] + 12]); return atan2(X - x, y - Y); } };
}
/* 그림의 그 점에 보이는 겉면의 자리. 그래야 몸이 돌 때 겉면을 따라 돌고, 뒤로 돌아가면 가려짐. 잠깐 펼친 판(loose)에는 붙이지 않음 */
function surface([X, Y], R, { n, cx, gy }, parts) {
  const x0 = round(X), y0 = round(Y); let k = -1, best = 1e9;
  for (let y = max(0, y0 - 12); y < min(n, y0 + 13); y++) for (let x = max(0, x0 - 12); x < min(n, x0 + 13); x++) { const d = (x - x0) ** 2 + (y - y0) ** 2; const f = R.face[y * n + x]; if (d < best && f && !parts[R.faces[f].part].loose) { best = d; k = y * n + x; } }
  if (k < 0) return null; const v = Y - gy, d = R.dep[k] - gy / KY * KZ; return { part: R.faces[R.face[k]].part, spot: [X - cx, v * KY + d * KZ, d * KY - v * KZ] };
}
/* 그 자리를 부품의 좌표로. 꺾인 몸도 조금씩 다가가 맞춤 */
function into(view, spot) {
  let p = [0, 0, 0]; for (let i = 0; i < 6; i++) { const w = view.from(p), gap = spot.map((t, j) => t - w[j]); p = p.map((t, j) => { const q = view.from(p.map((u, k) => u + (k === j ? 1 : 0))); return t + ((q[0] - w[0]) * gap[0] + (q[1] - w[1]) * gap[1] + (q[2] - w[2]) * gap[2]) / SIZE ** 2; }); } return p;
}
/* 상처가 겉면에 놓여 있을 때만 보임. 다른 것이 앞을 가리거나, 그 자리의 몸이 접혀 사라지면 숨김. 몸이 흔들릴 때 깜박이지 않게, 보이던 것은 조금 더 봐줌 */
function shown(o, [X, Y, D], R, n) {
  const x = round(X), y = round(Y), slack = o.on === false ? 0 : 4; let i = -1; if (x < 3 || y < 3 || x >= n - 3 || y >= n - 3) return o.on = false;
  for (const q of [0, 1, -1, n, -n, 3, -3, 3 * n, -3 * n]) if (R.face[y * n + x + q]) { i = y * n + x + q; break; } return o.on = i >= 0 && D > R.dep[i] - 4 - slack && D < R.dep[i] + 8 + slack;
}

/* ---------- 상처 그리기 ---------- */
/* x 몸이 그려진 캔버스, R 방금 그린 그림판(art/raster.js 의 raster), parts 그린 부품들, list 상처들 { what, i, way, t, n, q, at, tilt, small ... }
   o { t 지금, hot 달아오른 색, plate 장갑의 네 색, dark 구름 그늘, wounds 적마다 다른 값(fx/impact.js) }, core 몸통의 부품 */
export function scar(x, R, parts, yaw, to, list, { t, hot, plate, dark, wounds }, core = trunk(parts)) {
  const { n } = to, H = wounds.hole, body = viewOf(core, wounds.heart || [core.x, core.y, core.z], yaw, to), views = new Map([[undefined, body]]);
  const view = hub => { let v = views.get(hub); if (!v) { const p = parts.find(p => p.hub === hub); views.set(hub, v = p ? viewOf(p, [0, 0, 0], yaw, to) : body); } return v; }, spot = o => view(o.hub).see(o.at), seen = o => o.set && shown(o, spot(o), R, n);
  const near = body.from([0, 0, 0]), plated = (X, Y) => { const f = X < 0 || Y < 0 || X >= n || Y >= n ? 0 : R.face[Y * n + X]; return !f ? -1 : R.faces[f].m === wounds.plate ? 1 : 0; };
  /* 몸통에서 뻗어 나온 포신이나 뿔에는 되도록 뚫지 않음 */
  const stray = (X, Y) => { const k = Y * n + X; if (!H.reach || X < 0 || Y < 0 || X >= n || Y >= n || !R.face[k]) return 0; const y = (Y - to.gy) * KY + (R.dep[k] - to.gy / KY * KZ) * KZ; return max(0, Math.hypot(X - to.cx - near[0], y - near[1]) - H.reach); };
  for (let i = 0; i < list.length; i++) { /* 새 상처의 자리를 잡음 */
    const o = list[i]; if (o.set) continue;
    if (o.small) {
      const all = list.filter(q => q.small && q.set), on = all.filter(seen); if (all.length >= H.most * 2) { list.splice(list.indexOf(all.find(q => !on.includes(q)) || all[0]), 1); i--; }
      if (!place(o, on.map(h => [h, spot(h)]), list.filter(q => !q.small && q.what !== 'graze' && seen(q)).map(spot), H, body, plated, stray)) { list.splice(i--, 1); continue; }
    } else { o.at = body.turn(o.at); o.dir = atan2(-o.at[1], -o.at[0]); /* 때린 쪽. 찌그러진 몸이 기우는 쪽 */ }
    const s = surface(body.see(o.at), R, to, parts), up = body.up(o.at); if (s) { o.hub = parts[s.part].hub; o.at = into(view(o.hub), s.spot); o.tilt += up - view(o.hub).up(o.at); } o.set = true;
  }
  const spots = list.filter(seen).map(o => [o, spot(o)]); for (const o of list) o.see = null; for (const [o, p] of spots) o.see = [p[0] - to.cx, p[1] - to.gy];
  x.save(); if (H) drawHoles(x, spots.filter(([o]) => o.small), H, plate, t, dark, R, n);
  x.globalCompositeOperation = 'source-atop'; const dot = (X, Y, w, h, c) => { x.fillStyle = c; x.fillRect(round(X), round(Y), w, h); };
  for (const [o, p] of spots) if (!o.small) {
    const age = t - o.t, glow = age < 0.1 ? '#ffffff' : age < 0.28 ? '#d8f0ff' : age < 0.55 ? '#8fc8ff' : age < 0.9 ? '#4a94f0' : hot[hash(floor(t * 7), o.n) > 0.72 ? 1 : 2];
    (o.what === 'cut' || o.what === 'graze' ? gash : o.what === 'shot' ? puncture : dent)(dot, o, p, { age, glow, fat: wounds.size > 1 ? 1 : 0, up: view(o.hub).up(o.at) });
  } x.restore();
}
/* 칼자국. graze 는 장갑이 막은 총탄의 하얗게 긁힌 자국 */
function gash(dot, o, [X, Y], { age, glow, fat, up }) {
  const a = o.tilt + up, scratch = o.what === 'graze', long = (scratch ? 9 : o.i === 2 ? 19 : 15) * (fat ? 1.35 : 1), c = cos(a), s = sin(a), flat = abs(c) > abs(s), n = round(long * 2 * max(abs(c), abs(s))), thick = (o.i === 2 ? 5 : 4) + fat;
  for (let i = 0; i <= n; i++) {
    const u = i / n * 2 - 1, m = 1 - abs(u), qx = X + c * long * u, qy = Y + s * long * u, w = max(1, round(thick * min(1, m * 2.6))), v = w >> 1;
    if (scratch) { if (m > age / o.life) dot(qx, qy, 1, 1, age < 0.3 ? '#ffffff' : '#c5cde4'); }
    else if (flat) { dot(qx, qy - v - 1, 1, w + 1, INK); dot(qx, qy - v + w, 1, 1, '#e6ebf7'); if (w > 2) dot(qx, qy - v, 1, w - 2, glow); }
    else { dot(qx - v - 1, qy, w + 1, 1, INK); dot(qx - v + w, qy, 1, 1, '#e6ebf7'); if (w > 2) dot(qx - v, qy, w - 2, 1, glow); }
  }
}
/* 되돌려 보낸 총알이 뚫은 자리 */
function puncture(dot, o, [X, Y], { glow, fat }) {
  const r = 4 + fat; for (let q = -r; q <= r; q++) { const w = round(sqrt(max(0, (r + 0.4) ** 2 - q * q))); dot(X - w, Y + q, w * 2 + 1, 1, q > r - 2 ? '#e6ebf7' : INK); }
  for (let q = -r + 2; q <= r - 2; q++) { const w = r - 1 - abs(q); dot(X - w + 1, Y + q, w * 2 - 1, 1, glow); } for (let i = 0; i < 4; i++) { const a = i * 1.57 + o.n; for (let q = r; q < r + 4; q++) dot(X + cos(a) * q, Y + sin(a) * q * 0.8, 1, 1, INK); }
}
/* 찌그러짐: 움푹 꺼진 어둠, 아래쪽 밝은 테, 사방으로 간 금 */
function dent(dot, o, [X, Y], { age, glow, fat }) {
  const r = (6.5 + o.q * 1.5) * (fat ? 1.4 : 1);
  for (let q = -floor(r); q <= r; q++) { const w = round(sqrt(max(0, r * r - q * q)) * (0.9 + 0.2 * hash(q, o.n))), v = q * 0.72; if (abs(v - round(v)) <= 0.36) dot(X - w, Y + v, w * 2, 1, q > r * 0.55 ? 'rgba(255,255,255,.62)' : q < -r * 0.45 ? 'rgba(14,14,34,.82)' : 'rgba(14,14,34,.6)'); }
  for (let i = 0; i < 5; i++) { let a = i * 1.257 + o.n, x = X, y = Y; for (let q = 0; q < r * 1.7; q++) { x += cos(a); y += sin(a) * 0.75; a += (hash(q + i * 9, o.n) - 0.5) * 0.7; dot(x, y, q < r * 0.8 ? 2 : 1, 1, INK); if (q < r * (age < 0.55 ? 0.9 : 0.45)) dot(x, y, 1, 1, glow); } }
}
