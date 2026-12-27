/* 상자로 만든 모델(model.js)을 도트로 그리는 그림판. 면마다 어느 쪽을 보는지 기억했다가 색을 나중에 정함
     const R = Rasterizer({ colors: { W: [[91, 108, 174], ...네 색] }, ink: [20, 20, 42] });
     const pic = R.Flat(176, 176); pic.clear(); pic.add(put(상자들), 88, 122, 방향); const [그림, 그림자] = pic.finish();
   Raster  바탕. 깊이를 견주어 면을 찍고, 테두리와 안쪽 선을 두름. 면의 색은 finish 에 넘기는 함수가 정함
   Flat    빛이 한 방향으로 고정된 그림. 면의 밝기는 재료마다 네 계단
   그림과 그림자는 ImageData 이고 다시 그리면 덮어씀 */
import { FACES, verts } from './model.js';
const { floor, ceil, min, max, hypot, abs } = Math;

/* colors 재료 → 어두운 것부터 네 색 [r, g, b], ink 테두리의 색
   glow 스스로 빛나 테두리와 그림자가 없는 재료, lined 그중 테두리는 있는 재료, rims [[재료, 색]] 제 테두리가 있는 재료
   lift 재료 → 앞으로 당겨 그리는 깊이, thin 한 점씩 걸러 비치게 그리는 재료, seam 재료 → 안쪽 선의 밝기
   squash, rise 내려다보는 각도(땅의 세로와 높이가 화면에서 줄어드는 정도), sun 고정된 빛이 오는 쪽 */
export function Rasterizer({ colors, ink: INK0 = [20, 20, 42], glow = '', lined = '', rims = [], lift = {}, thin = '', seam = {}, squash = 0.6, rise = 0.8, sun = [-0.55, 0.35, 0.76] }) {
  const RIM = rims.map(([m]) => m), ROUND = new Uint8ClampedArray(3), round = c => { ROUND.set(c); return [...ROUND]; };
  /* 바닥에 눕힌 그림자 네모 둘. (sx, sy)는 높이 1마다 밀리는 거리 */
  const flatten = (v, f, sx, sy) => f.map(i => [v[i][0] + v[i][2] * sx, (v[i][1] + v[i][2] * sy) * squash, 0]);
  /* 세모 안의 점을 1로 찍음. 줄마다 양 끝만 구해 한 번에 채움 */
  function fill(a, c, d, w, h, to, grow) {
    const ux = c[0] - a[0], uy = c[1] - a[1], vx = d[0] - a[0], vy = d[1] - a[1], A = ux * vy - vx * uy; if (abs(A) < 1e-6) return;
    const y0 = max(0, floor(min(a[1], c[1], d[1]))), y1 = min(h - 1, ceil(max(a[1], c[1], d[1]))), P = [a, c, d];
    for (let y = y0; y <= y1; y++) {
      const Y = y + 0.5; let l = 1e9, r = -1e9;
      for (let i = 0; i < 3; i++) { const p = P[i], q = P[(i + 1) % 3]; if (p[1] <= Y === q[1] <= Y) continue; const x = p[0] + (q[0] - p[0]) * (Y - p[1]) / (q[1] - p[1]); if (x < l) l = x; if (x > r) r = x; }
      l = max(0, ceil(l - 0.5)); r = min(w - 1, floor(r - 0.5)); if (l <= r) { to.fill(1, y * w + l, y * w + r + 1); if (grow) grow(l, y, r + 1, y + 1); }
    }
  }
  /* 보는 눈: size 모델의 크기, ky와 kz 내려다보는 각도, far(줄) 바닥의 깊이, gap 안쪽 선을 긋는 깊이 차이, at 화면의 자리와 깊이 */
  const ABOVE = { size: 0.93, ky: squash, kz: rise, gap: 3.4, far: y => y / squash * rise, at: q => [q[0], q[1] * squash - q[2] * rise, q[1] * rise + q[2] * squash] };
  function Raster(w, h, eye = ABOVE) {
    const n = w * h, far = new Float32Array(n), dep = new Float32Array(n), face = new Int32Array(n), shade = new Uint8Array(n), faces = [null], img = new ImageData(w, h), dark = new ImageData(w, h), o32 = new Uint32Array(img.data.buffer), s32 = new Uint32Array(dark.data.buffer);
    for (let y = 0; y < h; y++) far.fill(eye.far(y), y * w, y * w + w);
    let id = 0;
    const R = { faces, face, dep, drawn: null, col: null }; /* col: 방금 칠한 면마다의 색 */
    /* 그림이 있는 네모 [왼쪽, 위, 오른쪽, 아래]. 지우고 칠할 때 나머지 빈 곳은 건너뜀. drawn 은 지난번 결과가 남아 있는 네모 */
    const box = [w, h, 0, 0], drawn = R.drawn = [0, 0, 0, 0], grow = (x0, y0, x1, y1) => { if (x0 < box[0]) box[0] = x0; if (y0 < box[1]) box[1] = y0; if (x1 > box[2]) box[2] = x1; if (y1 > box[3]) box[3] = y1; };
    R.clear = () => {
      for (let y = box[1]; y < box[3]; y++) { const a = y * w + box[0], b = y * w + box[2]; dep.set(far.subarray(a, b), a); face.fill(0, a, b); shade.fill(0, a, b); }
      box[0] = w; box[1] = h; box[2] = box[3] = 0; faces.length = 1; id = 0;
    };
    dep.set(far);
    const tri = (a, c, d, bias, fi, dith) => { /* 깊이까지 비교하는 세모. 면의 번호(fi)가 0이면 그림자 */
      const ax = a[0], ay = a[1], az = a[2], ux = c[0] - ax, uy = c[1] - ay, vx = d[0] - ax, vy = d[1] - ay, A = ux * vy - vx * uy; if (abs(A) < 1e-6) return;
      const x0 = max(0, floor(min(ax, c[0], d[0]))), x1 = min(w - 1, ceil(max(ax, c[0], d[0]))), y0 = max(0, floor(min(ay, c[1], d[1]))), y1 = min(h - 1, ceil(max(ay, c[1], d[1]))), z1 = c[2] - az, z2 = d[2] - az; if (x1 < x0 || y1 < y0) return; grow(x0, y0, x1 + 1, y1 + 1);
      const ku = vy / A, kv = -uy / A, ks = ku + kv;
      for (let y = y0; y <= y1; y++) {
        const Y = y + 0.5 - ay, bu = -vx * Y / A, bv = ux * Y / A, bs = bu + bv; let l = -1e9, r = 1e9; /* 이 줄에서 세모가 지나는 범위를 먼저 구하고, 그 안의 점만 따짐 */
        if (ku > 0) l = max(l, (-1e-4 - bu) / ku); else if (ku < 0) r = min(r, (-1e-4 - bu) / ku);
        if (kv > 0) l = max(l, (-1e-4 - bv) / kv); else if (kv < 0) r = min(r, (-1e-4 - bv) / kv);
        if (ks < 0) l = max(l, (1.0001 - bs) / ks); else if (ks > 0) r = min(r, (1.0001 - bs) / ks);
        const from = max(x0, floor(l + ax - 0.5) - 1), to = min(x1, ceil(r + ax - 0.5) + 1);
        for (let x = from; x <= to; x++) {
          const X = x + 0.5 - ax, u = (X * vy - vx * Y) / A, v = (ux * Y - X * uy) / A; if (u < -1e-4 || v < -1e-4 || u + v > 1.0001) continue;
          const i = y * w + x; if (!fi) { if (!face[i]) shade[i] = 1; continue; }
          if (dith && (x + y) & 1) continue; const z = az + z1 * u + z2 * v + bias; if (z > dep[i] - (face[i] ? 0 : 0.5)) { dep[i] = z; face[i] = fi; }
        }
      }
    };
    /* long: 높이 1마다 그림자가 밀리는 거리. 비우면 그림자 없음. flat: 빛이 고정된 옛 그림의 그림자 */
    R.add = (model, px, py, yaw, long, flat) => {
      id++;
      model.forEach((p, k) => {
        const v = verts(p, px, py, yaw, eye.size), c = [0, 0, 0]; for (const q of v) for (let i = 0; i < 3; i++) c[i] += q[i] / 8;
        const shiny = glow.includes(p.m), bias = lift[p.m] || 0, dith = thin.includes(p.m);
        for (const f of FACES) {
          const a = v[f[0]], e = v[f[1]], d = v[f[3]];
          let nx = (e[1] - a[1]) * (d[2] - a[2]) - (e[2] - a[2]) * (d[1] - a[1]), ny = (e[2] - a[2]) * (d[0] - a[0]) - (e[0] - a[0]) * (d[2] - a[2]), nz = (e[0] - a[0]) * (d[1] - a[1]) - (e[1] - a[1]) * (d[0] - a[0]);
          const L = hypot(nx, ny, nz) || 1; let mx = 0, my = 0, mz = 0; for (const i of f) { mx += v[i][0] / 4; my += v[i][1] / 4; mz += v[i][2] / 4; }
          const q = (nx * (mx - c[0]) + ny * (my - c[1]) + nz * (mz - c[2]) < 0 ? -1 : 1) / L; nx *= q; ny *= q; nz *= q;
          if (flat) { if (!shiny) { const q = flatten(v, f, long[0], long[1]); tri(q[0], q[1], q[2], 0, 0); tri(q[0], q[2], q[3], 0, 0); } }
          else if (!shiny && long && nx * long[0] + ny * long[1] < nz) { const q = flatten(v, f, long[0], long[1]); fill(q[0], q[1], q[2], w, h, shade, grow); fill(q[0], q[2], q[3], w, h, shade, grow); } /* 해를 보는 면만으로 그림자가 다 덮임 */
          if (ny * eye.kz + nz * eye.ky <= 0) continue;
          const s = f.map(i => eye.at(v[i], px, py)), fi = faces.length;
          faces.push({ m: p.m, nx, ny, nz, obj: id, part: k, glow: shiny, x: mx - px, y: my - py, z: mz });
          tri(s[0], s[1], s[2], bias, fi, dith); tri(s[0], s[2], s[3], bias, fi, dith);
        }
      });
    };
    /* lit(면) → [r, g, b], ink 테두리, dim 안쪽 선의 밝기, sh 그림자 [r, g, b, a], side [왼쪽, 오른쪽] 테두리가 받는 빛
       flat: 옛 그림의 셈(색을 반올림하고, 맞으면 선까지 밝아지고, 그림자가 몸 밑에도 남음) */
    R.finish = (lit, { ink = INK0, sh = [0, 0, 0, 0], hurt = 0, dim = [1, 1, 1], side = null, flat = false } = {}) => {
      const pack = flat ? c => { ROUND.set(c); return (255 << 24 | ROUND[2] << 16 | ROUND[1] << 8 | ROUND[0]) >>> 0; } : c => (255 << 24 | min(255, c[2]) << 16 | min(255, c[1]) << 8 | min(255, c[0])) >>> 0;
      const N = faces.length, burn = (c, on = hurt) => on ? c.map((t, j) => t + ([255, 214, 214][j] - t) * 0.7) : c, col = R.col = new Uint32Array(N), edge = new Uint32Array(N);
      for (let i = 1; i < N; i++) { const f = faces[i]; col[i] = pack(burn(lit(f))); if (!f.glow) { const r = colors[f.m][0], k = seam[f.m] || 0.7; const c = [r[0] * k * dim[0], r[1] * k * dim[1], r[2] * k * dim[2]]; edge[i] = pack(flat ? burn(round(c)) : c); } }
      const INK = pack(ink), EL = side && side[0] && pack(side[0]), ER = side && side[1] && pack(side[1]), OWN = rims.map(([, c]) => [0, 1].map(on => pack(burn(c, flat && hurt && on)))), SH = (sh[3] << 24 | sh[2] << 16 | sh[1] << 8 | sh[0]) >>> 0;
      for (let y = drawn[1]; y < drawn[3]; y++) { const a = y * w + drawn[0], b = y * w + drawn[2]; s32.fill(0, a, b); o32.fill(0, a, b); }
      const { gap } = eye, X0 = max(0, box[0] - 1), Y0 = max(0, box[1] - 1), X1 = min(w, box[2] + 1), Y1 = min(h, box[3] + 1); /* 테두리가 한 점 바깥에 그려짐 */
      drawn[0] = max(0, X0 - 3); drawn[1] = max(0, Y0 - 3); drawn[2] = min(w, X1 + 3); drawn[3] = min(h, Y1 + 3); /* 받아 간 쪽이 둘레에 덧칠한 것(art/foe.js)까지 */
      for (let y = Y0; y < Y1; y++) for (let x = X0, i = y * w + X0; x < X1; x++, i++) {
        const me = face[i]; if (shade[i] && (flat || !me)) s32[i] = SH;
        const r = x + 1 < w ? face[i + 1] : 0, l = x ? face[i - 1] : 0, d = y + 1 < h ? face[i + w] : 0, u = y ? face[i - w] : 0; if (me === r && me === l && me === d && me === u) { if (me) o32[i] = col[me]; continue; } /* 면의 안쪽이거나 빈 곳 */
        const M = faces[me]; let line = 0; /* 1 안쪽 선, 2 테두리, 3과 4 불빛을 받은 테두리(왼쪽, 오른쪽), 5부터 제 테두리가 있는 재료(rims) */
        for (let q = 0; q < 4; q++) {
          const j = q === 0 ? r : q === 1 ? l : q === 2 ? d : u; if (!j || j === me) continue;
          const F = faces[j]; if (F.glow && !lined.includes(F.m)) continue; const J = q === 0 ? i + 1 : q === 1 ? i - 1 : q === 2 ? i + w : i - w;
          if (!M || F.obj !== M.obj) { if (dep[J] > dep[i] - 2) { const own = RIM.indexOf(F.m); line = own >= 0 ? 5 + own : EL && !me && q === 0 ? 3 : ER && !me && q === 1 ? 4 : line === 3 || line === 4 ? line : 2; } }
          else if (F.part !== M.part && dep[J] - dep[i] > gap && !line && !M.glow) line = 1;
        }
        o32[i] = line === 2 ? INK : line === 3 ? EL : line === 4 ? ER : line > 4 ? OWN[line - 5][me ? 1 : 0] : line === 1 ? edge[me] : col[me];
      }
      return [img, dark];
    };
    return R;
  }
  /* 큰 땅 그림에 그림자만 찍음 */
  function castInto(mask, w, h, parts, px, py, yaw, long) {
    for (const p of parts) if (!glow.includes(p.m)) { const v = verts(p, px, py, yaw); for (const f of FACES) { const q = flatten(v, f, ...long); fill(q[0], q[1], q[2], w, h, mask); fill(q[0], q[2], q[3], w, h, mask); } }
  }
  /* 빛이 고르게 드는 그림. 면의 밝기는 네 계단 */
  const [LX, LY, LZ] = sun, tone = f => { const l = f.nx * LX + f.ny * LY + f.nz * LZ; return l > 0.72 ? 3 : l > 0.36 ? 2 : l > 0.02 ? 1 : 0; };
  const PLAIN = { sh: [16, 34, 14, 120], flat: true }, CAST = [-1 / LZ * 0.95 * LX, -1 / LZ * 0.95 * LY];
  function Flat(w, h) {
    const R = Raster(w, h);
    return { raster: R, clear: R.clear, add: (model, x, y, yaw = 0) => R.add(model, x, y, yaw, CAST, true), finish: hurt => R.finish(f => colors[f.m][tone(f)], { ...PLAIN, hurt }) };
  }
  return { Raster, Flat, castInto, tone };
}
