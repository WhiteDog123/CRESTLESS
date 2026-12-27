/* 바람(wind 단계). 싸울 때는 옅은 물결이 이따금 풀밭을 쓸고 지나가고, 마지막 적이 터지면 물결과 풀과 구름이 함께 멎으며 햇빛이 넓게 듦
   다음 웨이브 바로 앞에서 다시 불고, 보스 앞에서는 먹구름이 올 때까지 멎었다가 거세게 붊. 규칙은 읽기만 하고 난수를 쓰지 않음. 수치는 data/look.js */
import { hash } from '../art/shapes.js';
import { DATA, H, K, W, g } from '../core/config.js';
import { STAGES } from '../core/stages.js';
import { S, WAVES } from '../core/state.js';
import { FULL, PH, PW, SHADE, land, pane } from '../view/land.js';
import { clear, gloomy, sky, sunAt } from '../view/sky.js';
import { resting } from './rest.js';
const { ceil, exp, floor, hypot, max, min, round, sin } = Math, D = DATA.look.wind, SKY = DATA.look.sky, lerp = (a, c, u) => a + (c - a) * u;
/* 구름이 흐르는 쪽으로 붊 */
const FLOW = hypot(SKY.wind[0], SKY.wind[1] / K) || 1, UX = -SKY.wind[0] / FLOW, UY = -SKY.wind[1] / K / FLOW;

/* ---------- 물결 하나: 바람 쪽으로 나아가는 구불구불한 띠 ---------- */
let now = 0, clock = 0, breath = 1, still = 0, calmAt = -9, calm = true, gusts = [], next = 0, count = 0, blown = false, fresh = true; /* breath 바람의 세기 1~0, clock 그만큼 느려지는 시계 */
const TILE = Float32Array.from({ length: 4096 }, (_, i) => hash(i & 63, (i >> 6) + 300));
const n2 = (x, y) => { const X = floor(x), Y = floor(y); let u = x - X, v = y - Y; u *= u * (3 - 2 * u); v *= v * (3 - 2 * v); const a = X & 63, c = a + 1 & 63, d = (Y & 63) << 6, e = (Y + 1 & 63) << 6, p = TILE[d + a], q = TILE[e + a]; return p + (TILE[d + c] - p) * u + (q + (TILE[e + c] - q) * u - p - (TILE[d + c] - p) * u) * v; };
/* 화면의 바람 불어오는 쪽 바깥에서 시작 */
function blow([power, speed, wide], on = 0) {
  let at = 1e9; for (const x of [S.cx, S.cx + W]) for (const y of [S.cy / K, (S.cy + H + 40) / K]) at = min(at, x * UX + y * UY); gusts.push({ at: at - 70 + on, power, speed, wide, t: 0, n: ++count, old: false });
}
/* 한 점이 받는 바람 0~1. 앞은 가파르고 뒤는 길게 풀림 */
export function gustAt(x, y) {
  if (!gusts.length || !STAGES.wind) return 0; let v = 0; const a = x * UX + y * UY, b = x * -UY + y * UX;
  for (const o of gusts) { let d = o.at + o.speed * o.t - a; if (d < -70 || d > o.wide + 70) continue; d += (n2(b / 95 + o.n * 7, o.n) - 0.5) * 110 + (n2(b / 34, o.n * 3) - 0.5) * 30; if (d < 0 || d > o.wide) continue; const u = d / o.wide, k = u < 0.22 ? u / 0.22 : 1 - (u - 0.22) / 0.78; v = max(v, o.power * k * (0.62 + 0.38 * n2(b / 60 + 9, a / 80 - o.t * 0.7))); }
  return v;
}
/* 풀 한 포기가 누울 자리. 멎는 동안에는 누운 채로 멈춤. v: 그 자리의 물결 */
export const leanOf = (q, v) => 0.5 * sin(clock * 1.7 + q.x * 0.03 + q.y * 0.02) - D.lean * v - 1.2 * gloomy() * breath;
/* 물결 안의 풀은 뒤집힌 잎이 햇빛을 받아 밝아짐 */
export const gleam = (q, v) => { v *= breath; return v < 0.12 ? 0 : min(0.6, round(v * 5) / 5 * (sunAt(q.x, q.y) ? 0.7 : 0.55)); };

/* ---------- 때. 단계를 꺼도 계속 셈하여, 켜는 순간 이어짐 ---------- */
export function windStep(dt) {
  now += dt; if (fresh) { fresh = false; blow(D.first); gusts[0].t = 0.7; next = 4.2; } const rest = resting(), g0 = gloomy(), mid = (a, k = g0) => lerp(a[0], a[1], k);
  if (rest !== calm) { if (rest) { calmAt = now; blown = false; } else calmAt = calmAt < 0 ? -9 : now; calm = rest; }
  for (const o of gusts) { o.t += dt * breath; if (o.old) o.power *= exp(-dt * 5); } gusts = gusts.filter(o => o.t * o.speed < 1500 + o.wide && o.power > 0.03);
  if (!rest && breath > 0.5 && now > next) { blow([mid(D.power), mid(D.speed), mid(D.wide)]); next = now + mid(D.every) + hash(count, 5) * mid(D.more); }
  /* 멎는 것은 빠르게, 다시 부는 것은 다음 웨이브 조금 앞에서. 보스 앞에서는 먹구름이 올 때까지 멎어 있음 */
  const boss = (rest && S.wave === WAVES.length - 2 || WAVES[S.wave] && WAVES[S.wave].boss || S.scene) && g0 < 0.45 && !S.foes.some(e => e.state === 'rush'), hush = rest && (S.rest < DATA.waves.rest - D.wake || boss) || boss && still > 0.5;
  still = hush ? min(1, still + dt / 0.14) : max(0, still - dt / 0.7); breath = hush ? 1 - still : breath + (1 - breath) * min(1, dt * 9);
  if (!hush && !blown && now - calmAt < 9 && calmAt > 0) { blown = true; const dark = g0 > 0.3; for (const o of gusts) o.old = true; blow(dark ? D.dark : D.again, 50); next = now + (dark ? 1.3 : 3.4); } /* 멎어 있던 물결이 풀리고 새 물결이 이어받음 */
  sky.held += dt * (1 - breath); const want = hush && g0 <= 0.02 ? D.open : SKY.cover[0]; sky.open = sky.open < want ? min(want, sky.open + dt * 0.14) : max(want, sky.open - dt * 0.34);
  clock += dt * breath;
}
export function windReset() { now = clock = still = next = count = 0; breath = 1; calmAt = -9; calm = fresh = true; blown = false; gusts = []; sky.open = SKY.cover[0]; }

/* ---------- 짧은 잔디에 지나가는 물결: 옅은 햇빛. 흙과 돌바닥에는 생기지 않음 ---------- */
const PX = 2, SW = W / PX + 8, SH = (H + 24) / PX, CELL = 4, GW = ceil(SW / CELL) + 2, GH = ceil(SH / CELL) + 2, field = new Float32Array(GW * GH), lit = new Uint8Array(GW * GH);
const LW = floor(PW / PX), LH = floor(PH / PX), ROW = 12, TONE = FULL.map((v, k) => v / SHADE[k]); let sheen = null, green = null, drawn = null; /* green 잔디인 자리. 땅이 바뀌면 다시 */
/* 보이는 줄부터 한 프레임에 두 묶음씩 찾아 둠 */
function greens(L, a, b) {
  if (!green || green.L !== L) green = { L, q: new Uint8Array(LW * LH), ready: new Uint8Array(ceil(LH / ROW)) }; let n = 0;
  for (let i = max(0, floor(a / ROW)); i <= min(green.ready.length - 1, floor(b / ROW)) && n < 2; i++) if (!green.ready[i]) {
    n++; green.ready[i] = 1; const y0 = i * ROW, V = new Uint8Array(LW * (ROW + 4)), sum = new Uint8Array(LW), P = L.raw; L.cook(max(0, (y0 - 2) * PX), min(PH - 1, (y0 + ROW + 2) * PX));
    for (let y = 0; y < ROW + 4; y++) { const Y = y0 + y - 2; if (Y < 0 || Y >= LH) continue; for (let x = 0; x < LW; x++) { const j = (Y * PX * PW + x * PX) * 4, s = P[j + 1] * TONE[1]; if (s > P[j] * TONE[0] * 1.01 && s - P[j + 2] * TONE[2] > 12) V[y * LW + x] = 1; } }
    for (let x = 0; x < LW; x++) for (let y = 0; y < 4; y++) sum[x] += V[y * LW + x];
    for (let y = 0; y < ROW; y++) { const Y = y0 + y; if (Y >= LH) break; for (let x = 0; x < LW; x++) sum[x] += V[(y + 4) * LW + x]; if (Y > 1 && Y < LH - 2) for (let x = 2, v = sum[0] + sum[1] + sum[2] + sum[3]; x < LW - 2; x++) { v += sum[x + 2]; if (v > 13) green.q[Y * LW + x] = 1; v -= sum[x - 2]; } for (let x = 0; x < LW; x++) sum[x] -= V[y * LW + x]; }
  }
  return green.q;
}
export function drawGlint() {
  if (!STAGES.wind || !STAGES.light || !gusts.length || breath < 0.05) { drawn = null; return; }
  const X0 = floor(S.cx / PX) - 2, Y0 = floor(S.cy / PX) - 2; /* 주사율이 높으면 앞 프레임의 그림을 땅에 붙인 채로 한 번 더 씀 */
  if (!drawn || S.t - drawn.t > 0.0125 || S.t < drawn.t || Math.abs(X0 - drawn.X0) > 2 || Math.abs(Y0 - drawn.Y0) > 2) drawn = { t: S.t, X0, Y0, any: paint(X0, Y0) };
  if (drawn.any) g.drawImage(sheen, 0, 0, SW, SH, drawn.X0 * PX, drawn.Y0 * PX, SW * PX, SH * PX);
}
let image = null, dots = null;
function paint(X0, Y0) {
  if (!sheen) { sheen = pane(SW, SH); image = sheen.x.createImageData(SW, SH); dots = new Uint32Array(image.data.buffer); }
  const L = land(), G = greens(L, Y0, Y0 + SH), M = L.mask; let any = false; /* 바람의 세기는 성긴 칸에서 구해 사이를 이음 */
  for (let j = 0, i = 0; j < GH; j++) for (let k = 0; k < GW; k++, i++) { const x = (X0 + k * CELL) * PX, y = (Y0 + j * CELL) * PX / K, v = field[i] = gustAt(x, y) * breath; lit[i] = v > 0.15 ? (any = true, clear(x, y)) : 0; }
  if (!any) return false; dots.fill(0);
  for (let j = 0; j < GH - 1; j++) for (let k = 0; k < GW - 1; k++) {
    const i = j * GW + k, a = field[i], b = field[i + 1], c = field[i + GW], d = field[i + GW + 1]; if (a + b + c + d < 0.3) continue; const sun = lit[i] || lit[i + 1];
    for (let y = j * CELL, ye = min(SH, y + CELL); y < ye; y++) { const Y = Y0 + y, v = y / CELL - j; if (Y < 0 || Y >= LH) continue; for (let x = k * CELL, xe = min(SW, x + CELL); x < xe; x++) {
      const X = X0 + x; if (X < 0 || X >= LW || !G[Y * LW + X]) continue; const u = x / CELL - k, f = TILE[(X >> 2 & 63) + ((Y * 3 & 63) << 6)], q = a + (b - a) * u + (c + (d - c) * u - a - (b - a) * u) * v + (f - 0.5) * 0.07; if (q < 0.26) continue;
      const dim = !sun || M[Y * PX * PW + X * PX]; dots[y * SW + x] = (q > 0.6 ? f > 0.86 ? dim ? 0x4c000000 : 0x78000000 : dim ? 0x28000000 : 0x40000000 : dim ? 0x15000000 : 0x22000000) + 0x86dfe0;
    } }
  }
  sheen.x.putImageData(image, 0, 0); return true;
}
/* 지금의 바람. 검사용 */
export const weather = () => ({ breath, still, gusts: gusts.length, cover: sky.open });
