/* 기사의 생기와 장갑의 결(life 단계). 서 있는 동안 숨 쉬고, 무게를 옮기고, 무기를 고쳐 쥐고, 멈추면 장갑이 내려앉음. 장갑에는 해가 맺히는 모서리, 이음매, 긁힌 자리가 보임
   그림에만 쓰고 S 의 값과 난수는 건드리지 않음. 모두 S.t 로 바로 풀어서 1초에 몇 번 그려도 같은 빠르기. 멈출 때 빠지는 김은 fx/life.js, 수치는 data/look.js 의 life */
import { KY, KZ, add3, cl, mix, smooth, verts, wrap } from './sprite.js';
const { sin, cos, exp, max, min, abs, floor, PI } = Math, TAU = 2 * PI, DELAY = 0.14; /* DELAY: 앞의 자세에서 서는 자세로 이어지는 시간. 그 뒤부터 움직임 */
export const life = { on: false, breath: 2.6, deep: 1, shift: 3.6, fuss: [3.2, 9], settle: [0.5, 1], steam: [0.5, 1], edge: 1, seam: 1, worn: 0.38, slide: 1, gleam: [2.2, 3.8] }, D = life; /* 게임에서는 view/draw.js 가 data/look.js 의 값을 넣음 */
/* 0에서 1로 올랐다가 다시 0으로 */
const bump = (t, a, b, c, d) => smooth((t - a) / (b - a)) * (1 - smooth((t - c) / (d - c)));

/* ---------- 언제부터 서 있었는지 ---------- */
/* since 서기 시작한 때(-1이면 다른 일을 하는 중), from 그 바로 앞에 그린 때, went 마지막으로 움직인 때, rush 마지막으로 부스트나 대시로 움직인 때 */
const me = { S: null, last: -1, since: -1, from: 0, went: -9, rush: -9, hard: false, stop: false, wait: 0, hush: [-9, -9] }; /* hush: 마지막으로 장면이 돌던 [처음, 끝] */
/* 멈출 때마다 하나씩: { t 때, x, y, face, hard 부스트 뒤인지 }. fx/life.js 가 읽음 */
export const stops = [];
export function forget() { Object.assign(me, { last: -1, since: -1, went: -9, rush: -9, wait: 0, hush: [-9, -9] }); stops.length = 0; Object.assign(sheen, { at: -9, on: 0 }); }
/* 그릴 때마다 부름. 꺼져 있어도 이어서 재므로 켜면 곧바로 맞는 모습. idle: 아무 일 없이 서 있는지 */
export function watch(S, idle) {
  if (S.t < me.last || S.t - me.last > 1) forget(); const before = me.last < 0 ? S.t : me.last; me.S = S; me.last = S.t;
  if (S.scene || S.spear) { if (me.hush[1] < before) me.hush[0] = S.t; me.hush[1] = S.t; }
  if (S.boost || S.dash > 0 || S.slide > 0) me.rush = me.went = S.t; else if (S.moving) me.went = S.t;
  if (!idle) { me.since = -1; me.wait = DELAY; return; }
  if (me.since >= 0) return; me.since = S.t; me.from = before; me.hard = S.t - me.rush < 0.3;
  me.stop = S.t - me.went < 0.3; if (me.stop) { if (stops.length > 3) stops.shift(); stops.push({ t: S.t, x: S.x, y: S.y, face: S.face, hard: me.hard }); } /* 걷거나 달리다 섰을 때만. 쏘거나 벤 뒤에는 내려앉지 않음 */
}
const resting = () => me.S.t - me.from; /* 서 있던 시간 */
/* 보스의 등장과 최후 동안에는 숨만 쉬고 새 몸짓을 시작하지 않음. 이미 시작한 것은 끝까지 마쳐 자세가 튀지 않음. at: 몸짓이 시작된 때(서 있던 시간으로) */
const free = at => { const t = me.from + at; return t < me.hush[0] || t > me.hush[1]; };

/* ---------- 서 있는 동안의 자세 ---------- */
const limb = (P, k, o) => { const q = { ...P[k] }; for (const n in o) q[n] = add3(q[n], o[n]); return q; };
/* 두 무릎을 r, l 만큼 굽히고, 두 다리를 a 만큼 옆으로 기울임 */
const crouch = (P, r, l, a = 0) => ({ ...P, R: limb(P, 'R', { th: [r, a, 0], sh: [-r * 1.15, a, 0] }), L: limb(P, 'L', { th: [l, -a, 0], sh: [-l * 1.15, -a, 0] }) });
/* 무게를 싣는 발: -1 왼발, 1 오른발. shift 초마다 0.8초에 걸쳐 옮김 */
const side = t => { const n = floor(t / D.shift), u = smooth((t - n * D.shift - D.shift + 0.8) / 0.8), s = n % 2 ? -1 : 1; return s * (1 - 2 * u); };
function breathe(P, t, idle, saber) {
  const w = smooth((t - 0.1) / 0.5) * D.deep, m = side(idle) * w, b = (0.5 - 0.5 * cos(idle * TAU / D.breath)) * w, arm = 7 * b - 2 * w;
  const Q = crouch(P, w * (9 + 9 * max(0, -m)) - 7 * b, w * (9 + 9 * max(0, m)) - 7 * b, m * 6);
  Object.assign(Q, { pel: add3(Q.pel, [-3 * w, m * 5, m * 9]), tor: add3(Q.tor, [-7 * w + 9 * b, -m * 6, -m * 12]), head: add3(Q.head, [2 * w - 3 * b, m * 2, 0]), jet: [Q.jet[0] - 5 * b, Q.jet[1] + 5 * b], gun: add3(Q.gun, [-4 * b, 0, 0]) });
  Q.R = limb(Q, 'R', { ua: [3 * w, arm, 0], fa: [6 * w - 4 * b, 0, 0] }); Q.L = limb(Q, 'L', { ua: [2 * w, arm, 0], fa: [8 * w - 5 * b, 0, 0] });
  const c = idle < D.fuss[0] ? -1 : (idle - D.fuss[0]) % D.fuss[1];
  if (c >= 0 && c < 1.7 && free(idle - c)) { /* 무기를 고쳐 쥐고 날개를 털음 */
    const up = bump(c, 0, 0.28, 0.95, 1.3);
    if (saber) { Q.R = limb(Q, 'R', { ua: [34 * up, 10 * up, 0], fa: [52 * up, 4 * up, 0] }); Q.gun = mix(Q.gun, [38, 0, 20], up); Q.gun[0] = wrap(Q.gun[0] - smooth((c - 0.3) / 0.5) * 360); Q.blade = 0.12 * up; }
    else { Q.R = limb(Q, 'R', { ua: [30 * up, 4 * up, 0], fa: [58 * up, -12 * up, 0] }); Q.gun = mix(Q.gun, [30, 0, 34], up); }
    Q.wing = 0.62 * bump(c, 0.35, 0.6, 0.85, 1.25); Q.tor = add3(Q.tor, [5 * up, 0, -8 * up]);
  }
  if (c >= 4.2 && c < 6.8 && free(idle - c + 4.2)) { const u = c - 4.2, z = 46 * bump(u, 0, 0.3, 0.9, 1.25) - 40 * bump(u, 1.15, 1.5, 2.1, 2.55); Q.head = add3(Q.head, [0, 0, z]); Q.tor = add3(Q.tor, [0, 0, z * 0.22]); } /* 둘러봄 */
  return Q;
}
/* 멈춘 뒤 장갑이 두 번에 나누어 내려앉음 */
const drop = t => { const a = max(0, t - 0.04), b = max(0, t - 0.3); return exp(-a * 5.5) * sin(min(PI, a * 17)) * 1.25 + exp(-b * 9) * sin(min(PI, b * 22)) * 0.7; };
function sink(P, d) {
  if (d < 0.004) return P; const Q = crouch(P, 40 * d, 40 * d);
  return { ...Q, tor: add3(Q.tor, [-22 * d, 0, 0]), head: add3(Q.head, [-12 * d, 0, 0]), jet: [Q.jet[0] - 14 * d, Q.jet[1] + 26 * d], wing: 0.05 * d, R: limb(Q, 'R', { ua: [0, 26 * d, 0] }), L: limb(Q, 'L', { ua: [0, 30 * d, 0] }) };
}
/* 서 있는 자세 P 에 숨을 불어넣은 것. 아직이거나 꺼져 있으면 null */
export function alive(P, saber) {
  if (!life.on || me.since < 0) return null; const t = me.S.t - me.since - me.wait; if (t < 0) return null;
  const Q = breathe(P, t, resting(), saber); return me.stop ? sink(Q, drop(t) * D.settle[me.hard ? 1 : 0]) : Q;
}

/* ---------- 장갑의 결. 그림판이 면을 다 칠한 뒤, 점마다 어느 조각의 어디인지 되짚어 덧칠함. 빛(light)이 켜져 있을 때만 ---------- */
const sheen = { at: -9, slide: 0, on: 0, face: 0, x: 0, y: 0 }; /* slide 빛이 미끄러진 거리, on 지금 미끄러지는 세기 */
/* 몸이 돌거나 달린 만큼 빛이 장갑 위를 미끄러짐. 가만히 있으면 멈춤 */
export function glide(S, face) {
  const dt = S.t - sheen.at; if (dt < 0 || dt > 0.3) sheen.slide = sheen.on = 0;
  else if (dt > 0) { const go = wrap(face - sheen.face) / 130 + ((S.x - sheen.x) * 0.8 + (S.y - sheen.y) * 0.6) / 150; sheen.slide += go; sheen.on = max(sheen.on * exp(-dt * 3.2), min(1, abs(go) / dt / 1.1)); }
  Object.assign(sheen, { at: S.t, face, x: S.x, y: S.y });
}
const hash = n => { const v = sin(n * 127.1 + 11.7) * 43758.5453; return v - floor(v); }, NOZZLE = p => p.m === 'D' && p.w === 5 && p.d === 5 && p.h === 4; /* 등과 종아리의 배기구 */
/* 화면의 점을 조각 안의 자리로 되돌리는 셈. 한가운데가 0, 끝이 ±0.5 → [가운데 셋, 역행렬 아홉] */
const LO = [[0, 3, 4, 7], [0, 1, 4, 5], [0, 1, 2, 3]], HI = [[1, 2, 5, 6], [2, 3, 6, 7], [4, 5, 6, 7]];
function inside(p, px, py, yaw) {
  const v = verts(p, px, py, yaw).map(q => [q[0], q[1] * KY - q[2] * KZ, q[1] * KZ + q[2] * KY]), mid = [0, 1, 2].map(j => v.reduce((s, q) => s + q[j] / 8, 0));
  const [a, b, c] = HI.map((h, k) => [0, 1, 2].map(j => h.reduce((s, i, n) => s + (v[i][j] - v[LO[k][n]][j]) / 4, 0)));
  const x = [b[1] * c[2] - b[2] * c[1], b[2] * c[0] - b[0] * c[2], b[0] * c[1] - b[1] * c[0]], d = a[0] * x[0] + a[1] * x[1] + a[2] * x[2]; if (abs(d) < 1e-5) return null;
  return [...mid, ...[...x, c[1] * a[2] - c[2] * a[1], c[2] * a[0] - c[0] * a[2], c[0] * a[1] - c[1] * a[0], a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]].map(t => t / d)];
}
/* 면마다 한 번만 정하는 것. 장갑이 아니면 null */
function plateOf(f, parts, px, py, yaw, seats) {
  const p = parts[f.part], white = p.m === 'W'; if (f.glow || !white && p.m !== 'B' && !NOZZLE(p)) return null;
  const I = seats[f.part] === undefined ? seats[f.part] = inside(p, px, py, yaw) : seats[f.part]; if (!I) return null;
  const big = max(p.w, p.d) * p.h > 60 && p.h > 8 && p.burn === undefined, id = p.n ?? f.part, L = f.nx * -0.55 + f.ny * 0.35 + f.nz * 0.76;
  return { I, L, white, w: p.w, h: p.h, big, seam: big ? 0.12 * hash(id) - 0.2 : 0, worn: big && hash(id * 3.7) > 1 - D.worn, phase: id * 0.07, top: white ? [255, 255, 255] : [150, 205, 255], full: white ? 560 : 330 };
}
const COOL = [0.83, 0.9, 1.02];
/* R 그림판, img 다 칠한 그림, 나머지는 그림판에 넣은 그대로 */
export function coat(R, img, parts, px, py, yaw) {
  const { faces, face: F, dep, col, drawn: [X0, Y0, X1, Y1] } = R, w = img.width, H = img.height, D8 = img.data, D32 = new Uint32Array(D8.buffer), seats = [], known = [];
  const now = me.S ? me.S.t : 0, still = me.S && me.since >= 0 && now - me.last <= 1 ? resting() % D.gleam[1] - D.gleam[0] : -1, gleam = still > 0 && still < 0.75 && free(resting() - still) ? 70 + still / 0.75 * 130 : 0, moving = now - sheen.at > 0.3 ? 0 : sheen.on * D.slide;
  for (let y = max(1, Y0); y < min(H - 1, Y1); y++) for (let x = max(1, X0), i = y * w + x; x < min(w - 1, X1); x++, i++) {
    const me = F[i]; if (!me || D32[i] !== col[me]) continue; /* 테두리와 안쪽 선은 그대로 */
    let o = known[me]; if (o === undefined) o = known[me] = plateOf(faces[me], parts, px, py, yaw, seats); if (!o) continue;
    const { I, L, white } = o, a = x + 0.5 - I[0], b = y + 0.5 - I[1], c = dep[i] - I[2], u = I[3] * a + I[4] * b + I[5] * c, t = I[9] * a + I[10] * b + I[11] * c;
    let k = white ? t < -0.08 ? 0.86 : 0.93 : 0.92, cool = white, lit = 0; /* 아래쪽은 하늘빛이 도는 한 단계 */
    /* 해를 받는 모서리: 위나 왼쪽이 다른 면이면서 이쪽이 앞 */
    if (L > 0.1) { let n = F[i - w], rim = n !== me && (!n || dep[i - w] < dep[i] + 0.8); if (!rim && L > 0.36) { n = F[i - 1]; rim = n !== me && (!n || dep[i - 1] < dep[i] + 0.8); } if (rim) lit = (L > 0.36 ? 1 : 0.55) * D.edge; }
    if (o.big) {
      /* 이음매: 큰 장갑을 가로지르는 한 줄과, 그 아래의 가는 빛 */
      if (!lit) { const s = (t + o.seam) * o.h; if (abs(s) < 0.6) { k = mix(k, white ? 0.58 : 0.6, D.seam); cool = true; } else if (s < 0 && s > -1.7) lit = 0.7 * D.seam; }
      /* 긁힌 자리: 짧고 비스듬하게 한 줄 */
      if (o.worn) { const e = (t + 0.2) * o.h, q = u * o.w; if (abs(e * 0.8 - q * 0.6) < 0.55 && abs(e * 0.6 + q * 0.8) < 2.6) { k = 0.66; cool = true; lit = 0; } }
    }
    if (moving > 0.03 && L > -0.1) { const z = ((t * 0.8 + u * 0.5 + sheen.slide * 1.6 + o.phase) % 1 + 1) % 1; if (abs(z - 0.5) < 0.11) lit = max(lit, 0.95 * min(1, moving * 1.6)); }
    /* 가만히 서 있으면 몇 초에 한 번, 해가 온몸을 비스듬히 훑고 지나감 */
    if (gleam && L > -0.2) { const z = x * 0.5 + y - gleam; if (z > -9 && z < 0 || z > 3 && z < 6) lit = 1; }
    const j = i * 4, glow = lit && lit * (0.5 + 0.5 * cl((D8[j] + D8[j + 1] + D8[j + 2]) / o.full) ** 0.6);
    for (let n = 0; n < 3; n++) { const v = D8[j + n] * k * (cool ? COOL[n] : 1); D8[j + n] = v + (o.top[n] - v) * glow; }
  }
}
