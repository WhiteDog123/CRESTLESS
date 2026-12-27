/* 라이플 일반 사격이 적의 장갑에 남기는 총상: 구멍 둘레의 쇠가 꽃잎처럼 밖으로 말려 올라감
   도트 그림을 한 번만 만들어 두고 찍음. 안쪽은 몸이 있는 곳에만, 꽃잎은 윤곽 밖으로도 나감
   hole(적마다 다른 값): r 크기, gap 서로 떨어지는 거리, most 가장 많은 수, from과 step 자리를 찾는 깊이와 촘촘함, reach 몸통의 반지름(밖으로 뻗은 포신과 뿔은 피함), keep 피할 자리 [x, y, z, 반지름](예고할 때 빛나는 눈) */
import { TAU, cl } from './sprite.js';
import { hash, pane } from './shapes.js';
const { cos, sin, hypot, max, min, floor, round, abs, atan2, PI } = Math;
export const INK = '#14142a', PIT = '#0b0b18';
/* 구멍의 가장자리가 식는 차례와 때(초). 끝나면 어두운 구멍만 남음 */
const RIM = ['#ffffff', '#d8f0ff', '#8fc8ff', '#4a94f0', '#2a5cbe', null], COOL = [0.09, 0.28, 0.55, 0.9, 1.4], PETALS = 6;
const stageOf = age => { let i = 0; while (i < 5 && age > COOL[i]) i++; return i; };
const css = (c, dark) => `rgb(${c.map((v, i) => round(v * (dark ? [0.5, 0.52, 0.66][i] : 1))).join()})`; /* dark 구름 그늘. 달아오른 빛만 그대로이고 쇠는 어두워짐 */
const made = new Map();
/* plate 장갑의 네 색(어두움부터), v 모양의 번호, R 크기, heat 식은 정도 */
function stamp(plate, v, R, heat, dark) {
  const key = [plate[2], v, R, heat, dark].join(); let s = made.get(key); if (s) return s;
  const m = R * 3, n = m * 2 + 1, inn = pane(n, n), out = pane(n, n), a = inn.getContext('2d'), b = out.getContext('2d'), C = plate.map(c => css(c, dark)), hot = RIM[heat], open = R * 0.62;
  const put = (to, x, y, c) => { to.fillStyle = c; to.fillRect(m + x, m + y, 1, 1); };
  for (let y = -m; y <= m; y++) for (let x = -m; x <= m; x++) {
    const r = hypot(x, y * 1.12), t = atan2(y, x); if (r < open) put(a, x, y, hot && (r > open - 1.3 || heat < 1) ? hot : PIT);
    /* 꽃잎. 해를 받는 왼쪽 위의 안쪽 면은 어둡고, 말려 넘어간 끝은 밝음 */
    const u = ((t / TAU + 1 + v * 0.09) % 1) * PETALS, i = floor(u), f = abs(u - i - 0.5) * 2, tip = R * (1.2 + 0.35 * hash(i + v * 5, 2)), k = (r - open + 0.6) / (tip - open); if (k < 0 || k > 1) continue;
    const w = 0.94 - k * 0.8; if (f > w) { if (f < w + 0.24) put(b, x, y, INK); continue; }
    const sun = cos(t + PI * 0.75); put(b, x, y, k > 0.86 ? INK : k > 0.62 ? sun > -0.3 ? C[3] : C[2] : k > 0.3 ? sun > 0.2 ? C[0] : C[1] : hot || C[0]);
  }
  made.set(key, s = { inn, out, m }); return s;
}

/* 맞은 쪽에서 볼 수 있는 자리들을 그림에 옮겨 보고, 장갑이 넓게 깔린 곳을 고름. 앞서 난 구멍과 다른 상처와 눈은 피함. 다 찼으면 가까운 구멍이 벌어지고 false
   o { ang 맞은 방향, n }, spots 지금 보이는 [구멍, 그림의 점], dents 다른 상처의 점, view 몸의 좌표를 그림의 점으로(art/wounds.js), plated(점) 장갑인지: 1 장갑, 0 다른 곳, -1 몸의 밖, stray(점) 몸통에서 벗어난 거리 */
export function place(o, spots, dents, hole, view, plated, stray) {
  const back = o.ang + PI, side = o.ang + PI / 2, eye = hole.keep && [...view.look(hole.keep), hole.keep[3]];
  let top = -1e9, pick = null, near = null, room = 1e9;
  for (const far of hole.from) for (let u = -4; u <= 4; u++) for (let z = -4; z <= 5; z++) {
    const s = hole.step, at = view.turn([cos(back) * far + cos(side) * u * s, sin(back) * far + sin(side) * u * s, z * s]), [X, Y] = view.see(at); let q = 0;
    for (let i = 0; i < 13; i++) { const r = i ? i < 5 ? hole.r * 0.5 : hole.r * 0.95 : 0, t = i * 0.785 + (i > 4 ? 0.4 : 0), v = plated(round(X + cos(t) * r), round(Y + sin(t) * r)); q += v < 0 ? -1.4 : v ? 1 : 0.1; }
    q += hash(u * 3 + z, o.n) * 1.6 + max(0, far - 10) * 0.02 - hypot(u, z) * 0.35 - min(6, stray(round(X), round(Y)) * 0.8); if (eye) { const d = hypot(X - eye[0], Y - eye[1]), e = eye[3] + hole.r * 0.6; if (d < e) q -= (e - d) * 2.2; }
    let d0 = 1e9, w0 = null; for (const [h, p] of spots) { const d = hypot(X - p[0], Y - p[1]); if (d < d0) { d0 = d; w0 = h; } } if (d0 < hole.gap) q -= (hole.gap - d0) * 1.6;
    for (const p of dents) { const d = hypot(X - p[0], Y - p[1]); if (d < hole.gap) q -= (hole.gap - d) * 0.6; }
    if (q > top) { top = q; pick = at; near = w0; room = d0; }
  }
  if (near && (spots.length >= hole.most || room < hole.gap * 0.6)) { near.level = min(2, (near.level || 0) + 1); near.t = o.t; return false; }
  o.at = pick; return true;
}
/* spots [구멍, 그림의 점]. 안쪽을 먼저 다 찍고 꽃잎을 얹음. 둘레가 거의 몸이면 꽃잎이 윤곽 밖으로도 나가고, 가는 곳에 걸쳐 있으면 몸 위에만 */
export function drawHoles(x, spots, hole, plate, t, dark, R, n) {
  const all = spots.map(([o, [X, Y]]) => { const s = stamp(plate, o.n % 6, hole.r + (o.level || 0) * (hole.r > 8 ? 2 : 1), stageOf(t - o.t), dark); let on = 0; for (let i = 0; i < 8; i++) if (R.face[round(Y + sin(i * PI / 4) * hole.r * 0.8) * n + round(X + cos(i * PI / 4) * hole.r * 0.8)]) on++; return [s, round(X) - s.m, round(Y) - s.m, on > 5]; });
  x.globalCompositeOperation = 'source-atop'; for (const [s, X, Y] of all) x.drawImage(s.inn, X, Y);
  for (const [s, X, Y, free] of all) { x.globalCompositeOperation = free ? 'source-over' : 'source-atop'; x.drawImage(s.out, X, Y); }
}
