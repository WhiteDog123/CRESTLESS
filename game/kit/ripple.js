/* 풀의 물결: cell 간격의 칸에서 높이가 옆으로 번짐. 지나간 자리의 풀은 양옆으로 갈라졌다가 돌아옴
     const F = Ripple({ width: 1400, height: 1400, blocked: (x, y) => 벽인지 });
     F.part(1, 방향x, 방향y, x, y); F.flow(dt, x, y); const [눕는 정도, 밝기] = F.at(x, y) || [0, 0]; F.sheen(g, 화면 왼쪽, 화면 위);
   (x, y) 둘레 reach 칸만 움직임. wide, high 화면의 크기, covers(X, Y) 화면의 그 점이 풀밭인지, edge 그리지 않는 가장자리 */
import { cl } from './math.js';
import { Beat } from './loop.js';
const { abs, floor, hypot, max, min, round, sign } = Math;

export function Ripple({ width, height, cell: C = 8, reach = 74, squash = 0.6, wide = 680, high = 400, blocked = () => false, covers = () => true, edge = [0, 0, 0, 0] }) {
  const NX = Math.ceil(width / C), NY = Math.ceil(height / C), grid = () => new Float32Array(NX * NY), wave = grid(), pace = grid(), lay = grid(), layT = grid().fill(99), rock = new Uint8Array(NX * NY), beat = Beat(60);
  let ready = false; const look = () => { ready = true; for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) if (blocked(x * C, y * C)) rock[y * NX + x] = 1; };
  function step(dt, X, Y) {
    const cx = floor(X / C), cy = floor(Y / C), R = reach, x0 = max(1, cx - R), x1 = min(NX - 2, cx + R), y0 = max(1, cy - R), y1 = min(NY - 2, cy + R), c = (250 * dt / C) ** 2, damp = Math.exp(-1.15 * dt);
    for (let y = y0; y <= y1; y++) for (let x = x0, i = y * NX + x0; x <= x1; x++, i++) if (!rock[i]) { const q = wave[i], n = (rock[i - 1] ? q : wave[i - 1]) + (rock[i + 1] ? q : wave[i + 1]) + (rock[i - NX] ? q : wave[i - NX]) + (rock[i + NX] ? q : wave[i + NX]) - 4 * q; pace[i] = (pace[i] + n * c - q * 0.024) * damp; }
    for (let y = y0; y <= y1; y++) for (let x = x0, i = y * NX + x0; x <= x1; x++, i++) { wave[i] = (wave[i] + pace[i]) * 0.9975; if (abs(wave[i]) < 1e-5) wave[i] = 0; layT[i] += dt; }
  }
  function part(v, dx, dy, px, py) {
    if (!ready) look();
    const cx = px / C, cy = py / C;
    for (let y = floor(cy - 5); y <= cy + 5; y++) for (let x = floor(cx - 5); x <= cx + 5; x++) {
      const i = y * NX + x, a = x - cx, b = y - cy, d = hypot(a, b); if (x < 1 || y < 1 || x >= NX - 1 || y >= NY - 1 || rock[i]) continue;
      if (d < 3.4) wave[i] += (2.6 - wave[i]) * 0.4 * v * (1 - d / 3.4);
      if (d < 3) { const side = dx * b - dy * a, w = side >= 0 ? 1 : -1, up = abs(dy) > 0.35; lay[i] = cl(1.25 - abs(side) / 3) * (up ? sign(-dy * w) || 1 : dx > 0 ? 0.85 : -0.85); layT[i] = 0; }
    }
  }
  /* 물결의 등은 밝고 골은 어둡게, 풀밭 위에만 점묘로 */
  const SW = wide / 2 + 20, SH = high / 2 + 20, LIGHT = [0x2a74dcd0, 0x4c80e4da], DARK = [0x2c142418, 0x4c142418]; let sheet = null, sc, pic = null, dots;
  function sheen(g, left, top) {
    if (!pic) { sheet = Object.assign(document.createElement('canvas'), { width: SW, height: SH }); sc = sheet.getContext('2d'); pic = sc.createImageData(SW, SH); dots = new Uint32Array(pic.data.buffer); }
    const X0 = floor(left / 2) * 2 - 20, Y0 = floor(top / 2) * 2 - 20; let any = false; dots.fill(0);
    for (let Y = max(0, Math.ceil((edge[1] - Y0) / 2)); Y < SH; Y++) { const py = Y0 + Y * 2; if (py >= round(height * squash) - edge[3]) break; const fy = py / squash / C, iy = floor(fy); for (let X = max(0, Math.ceil((edge[0] - X0) / 2)); X < SW; X++) {
      const px = X0 + X * 2; if (px >= width - edge[2]) break;
      const fx = px / C, ix = floor(fx), i = iy * NX + ix, held = layT[i] < 3 ? abs(lay[i]) * (1 - layT[i] / 3) * 0.34 : 0; if (!held && !wave[i] && !wave[i + 1] && !wave[i + NX] && !wave[i + NX + 1]) { X = Math.ceil(((ix + 1) * C - X0) / 2) - 1; continue; } /* 잔잔한 칸은 통째로 건너뜀 */
      if (!covers(px, py)) continue; const o = Y * SW + X;
      const u = fx - ix, v = fy - iy, q = (wave[i] * (1 - u) + wave[i + 1] * u) * (1 - v) + (wave[i + NX] * (1 - u) + wave[i + NX + 1] * u) * v + held, d = ((X & 1) * 2 + (Y & 1) * 3 & 3) * 0.035;
      if (q > 0.16 + d) dots[o] = LIGHT[q > 0.42 + d ? 1 : 0]; else if (q < -0.11 - d) dots[o] = DARK[q < -0.3 - d ? 1 : 0]; else continue; any = true;
    } }
    if (any) { sc.putImageData(pic, 0, 0); g.drawImage(sheet, X0, Y0, SW * 2, SH * 2); }
  }
  return {
    part, sheen, beat,
    /* 물결은 늘 1/60초씩만 나아감. 느린 프레임을 한 번에 계산하면 옆 칸끼리 값이 폭주해 격자무늬가 남음 */
    flow(dt, x, y) { if (!ready) look(); for (let n = beat.take(dt); n--;) step(1 / 60, x, y); },
    /* 한 자리의 풀이 [더 눕는 정도, 더해지는 밝기]. 잔잔하면 null */
    at(x, y) {
      const i = round(y / C) * NX + round(x / C), v = wave[i], held = lay[i] * cl(1 - layT[i] / 3), lift = v * 1.5 + abs(held) * 0.4, bend = held * 7 - (wave[i + 1] - wave[i - 1]) * 22;
      return abs(bend) < 0.05 && abs(lift) < 0.1 ? null : [bend, abs(lift) < 0.1 ? 0 : max(-0.4, min(0.6, lift))];
    },
    wipe() { beat.reset(); wave.fill(0); pace.fill(0); lay.fill(0); layT.fill(99); },
  };
}
