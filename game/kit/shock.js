/* 충격파와 아지랑이. 투명한 고리가 화면을 밀며 퍼지고, 뜨거운 자리의 공기가 일렁임
     const F = Shock(g); const ring = { x, y, t: 0, far: 220, p: 1 };
     프레임마다: ring.t += dt; 다 그린 뒤 F.push([ring], 지금 시각); F.haze(x, y, 72, 96, 진하기, 씨앗, 지금 시각);
   화면을 점으로 되읽지 않고, 그려 둔 화면을 옆 그림판에 떠서 도트째 비켜 옮겨 그림. 같은 만큼 비키는 이웃 칸은 하나로 이어 가벼움
   그림판 g 는 카메라만큼 옮겨진 채(translate, 정수배 scale)로 부름 */
import { cl, hash, out3 } from './math.js';
const { abs, cbrt, ceil, floor, hypot, max, min, round, sin, sqrt, PI } = Math;

/* long 끝까지 퍼지는 시간, soon, gone 고리가 보이는 때와 사라지는 때, band [하나일 때, 겹칠 때] 고리의 폭의 절반, strength 미는 거리(도트)
   고리 { x, y, t, far 끝의 반지름, p 세기, heavy 큰 것(뒤에 선 몸을 건드리지 않음), fire 이 반지름의 불꽃 안쪽은 건드리지 않음 } */
export function Shock(g, { squash = 0.6, long: LONG = 0.42, soon: SOON = 0.07, gone: GONE = 0.3, band = [26, 18], strength = 9, cell: CELL = 4, leap: LEAP = 3 } = {}) {
  const cv = g.canvas; let held = null;
  const reach = o => o.far * out3(o.t / LONG), late = (d, far) => (1 - cbrt(1 - min(0.999, d / far))) * LONG; /* 고리의 반지름, 고리가 d 만큼 떨어진 곳에 닿는 때 */
  /* 화면의 네모(캔버스 점)를 옆 그림판에 뜸. 그림판의 (0, 0)이 화면의 (X, Y) */
  const pad = () => document.createElement('canvas').getContext('2d'), glass = pad(), mist = pad();
  function lift(to, X, Y, w, h) { const c = to.canvas; if (c.width < w || c.height < h) { c.width = max(c.width, w); c.height = max(c.height, h); } to.imageSmoothingEnabled = false; to.globalCompositeOperation = 'copy'; to.drawImage(cv, X, Y, w, h, 0, 0, w, h); }
  /* 바로 윗줄에 같은 자리, 같은 폭이 있으면 아래로 이어 붙임 */
  const lots = new Map();
  function put(key, x, y, w, h) { const q = lots.get(key); if (!q) return void lots.set(key, [x, y, w, h]); for (let i = q.length - 4, e = max(0, i - 8); i >= e; i -= 4) if (q[i] === x && q[i + 2] === w && q[i + 1] + q[i + 3] === y) { q[i + 3] += h; return; } q.push(x, y, w, h); }
  const paint = q => { for (let i = 0; i < q.length; i += 4) g.fillRect(q[i], q[i + 1], q[i + 2], q[i + 3]); };
  /* 떠 둔 그림(im, 왼쪽 위 X, Y, 크기 w, h)에서 (dx, dy) 떨어진 곳을 옮겨 그림 */
  function shift(im, q, dx, dy, X, Y, w, h) { for (let i = 0; i < q.length; i += 4) { const x = q[i] - dx - X, y = q[i + 1] - dy - Y; if (x >= 0 && y >= 0 && x + q[i + 2] <= w && y + q[i + 3] <= h) g.drawImage(im, x, y, q[i + 2], q[i + 3], q[i], q[i + 1], q[i + 2], q[i + 3]); } }
  /* ---------- 화면을 미는 고리 ---------- */
  const live = o => o.t >= SOON && o.t < GONE, force = o => min(1, 1.5 * (1 - o.t / GONE));
  /* spare [[x, y]] 건드리지 않을 작은 것들(화면 도트), still [x, y] 일그러지지 않을 주인공의 발. 민 것이 있으면 { on 고리들, band } */
  function push(rings, t, { spare = [], still = null } = {}) {
    const on = rings.filter(live), M = g.getTransform(), n = M.a, BAND = band[on.length > 1 ? 1 : 0]; if (!on.length) return null; lots.clear(); for (const o of on) cells(o, on, BAND, M, spare, still); if (!lots.size) return null;
    const e = span(on, 0, BAND, M); if (e[2] <= e[0] || e[3] <= e[1]) return null; const a = round(M.e), b = round(M.f);
    /* 화면은 1/20초마다 한 번만, 고리가 그동안 퍼질 곳까지 떠서 함께 씀. 그 사이 카메라가 움직인 만큼(x, y)은 되돌림 */
    let x = held ? a - held.a : 0, y = held ? b - held.b : 0;
    if (!held || held.n !== n || held.wide !== cv.width || t < held.t || t - held.t > 0.045 || e[0] - x < held.X && held.X > 0 || e[1] - y < held.Y && held.Y > 0 || e[2] - x > held.X + held.w && held.X + held.w < cv.width || e[3] - y > held.Y + held.h && held.Y + held.h < cv.height) {
      const [X, Y, R, B] = span(on, 0.05, BAND, M); held = { t, n, wide: cv.width, a, b, X, Y, w: R - X, h: B - Y }; lift(glass, X, Y, R - X, B - Y); x = y = 0;
    }
    const k = max(...on.map(force)), rims = [`rgba(255,250,236,${round(k * 9) / 28})`, `rgba(18,24,46,${round(k * 8) / 36})`]; g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
    for (const [id, q] of lots) if (id > 1) shift(glass.canvas, q, x + round((floor(id / 100) - 50) * n), y + round((id % 100 - 50) * n), held.X, held.Y, held.w, held.h);
    for (const i of [0, 1]) if (lots.has(i)) { g.fillStyle = rims[i]; paint(lots.get(i)); }
    g.restore();
    return { on, band: BAND };
  }
  /* 지금부터 more 초 뒤까지 고리들이 닿을 네모(캔버스 점) */
  function span(on, more, BAND, M) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const o of on) { const r = o.far * out3((o.t + more) / LONG) + BAND + (more ? 24 : 16); x0 = min(x0, o.x - r); x1 = max(x1, o.x + r); y0 = min(y0, (o.y - r) * squash); y1 = max(y1, (o.y + r) * squash); }
    return [max(0, floor(x0 * M.a + M.e)), max(0, floor(y0 * M.d + M.f)), min(cv.width, ceil(x1 * M.a + M.e)), min(cv.height, ceil(y1 * M.d + M.f))];
  }
  /* 고리가 지나는 칸을 비키는 만큼(X, Y)으로 나누어 담음. 0 은 앞의 밝은 테두리, 1 은 뒤의 어두운 테두리 */
  function cells(o, on, BAND, M, spare, still) {
    const r = reach(o), out = r + BAND, top = strength * force(o) * min(1.25, o.p); if (r < 12) return;
    const cx = o.x, cy = o.y * squash, L = -M.e / M.a, T = -M.f / M.d, R = L + cv.width / M.a, B = T + cv.height / M.d, c = CELL; if (cx + out < L || cx - out > R || cy + out * squash < T || cy - out * squash > B) return;
    const hole = max(o.fire ? o.fire * out3((o.t + 0.02) / 0.34) + 6 : 0, r - BAND), px = x => round(x * M.a + M.e), py = y => round(y * M.d + M.f); /* 불꽃의 고리 안쪽은 건드리지 않음 */
    const near = on.filter(q => q !== o).map(q => [q.x - cx, q.y - o.y, (reach(q) - 3) ** 2]).filter(q => reach(o) + sqrt(q[2]) + BAND > hypot(q[0], q[1])), /* 다른 고리의 안쪽에 든 칸은 빼서, 겹친 고리가 하나의 큰 물결로 이어짐 */
      safe = spare.filter(([x, y]) => abs(x - cx) < out + 20 && abs(y - cy) < out + 20);
    for (let y = floor(max(T, cy - out * squash) / c) * c; y < min(B, cy + out * squash); y += c) {
      const v = (y + c / 2 - cy) / squash, w1 = out * out - v * v; if (w1 <= 0) continue; const w0 = hole * hole - v * v, e1 = sqrt(w1), e0 = w0 > 0 ? sqrt(w0) : 0, P = py(y), h = py(y + c) - P, mine = still && y < still[1] + 10 && y > still[1] - 62;
      for (const s of e0 ? [-1, 1] : [0]) {
        let from = 0, len = 0, key = -1, rim = -1, rimFrom = 0, x = floor(max(L, cx + (s > 0 ? e0 : -e1)) / c) * c; const e = min(R, cx + (s < 0 ? -e0 : e1));
        const shut = x => { if (len) { const Q = px(from); put(key, Q, P, px(x) - Q, h); } len = 0; key = -1; }, end = x => { if (rim >= 0) { const Q = px(rimFrom); put(rim, Q, P, px(x) - Q, h); } rim = -1; };
        for (; x < e; x += c) {
          const u = x + c / 2 - cx, d = hypot(u, v) || 1, z = (d - r) / BAND, k = 1 - z * z;
          if (k <= 0 || o.heavy && abs(u) < 62 && y < cy + 4 || near.length && near.some(([a, b, q]) => (u - a) ** 2 + (v - b) ** 2 < q) || safe.length && safe.some(([a, b]) => abs(a - x) < 18 && abs(b - y) < 18)) { shut(x); end(x); continue; }
          const f = mine && abs(x + c / 2 - still[0]) < 30 ? 0 : top * k, X = round(u / d * f / LEAP) * LEAP, Y = round(v / d * f * squash / LEAP) * LEAP, to = X || Y ? (X + 50) * 100 + Y + 50 : -1, t = z > 0.3 && z < 0.8 ? 0 : z < -0.35 && z > -0.85 ? 1 : -1;
          if (to !== key) { shut(x); if (to > 0) { key = to; from = x; len = 1; } } if (t !== rim) { end(x); if (t >= 0) { rim = t; rimFrom = x; } }
        }
        shut(x); end(x);
      }
    }
  }
  /* ---------- 아지랑이: 두 도트 높이의 줄이 좌우로 한 도트씩 흔들림. (x, y) 아래 가운데, a 진하기 0~1 ---------- */
  function haze(x, y, wide, tall, a, seed, t) {
    const M = g.getTransform(), n = M.a, X0 = round((round(x - wide / 2) - 4) * n + M.e), Y0 = round(round(y - tall) * n + M.f), ww = round((wide + 8) * n), row = round(2 * n), rows = floor(tall / 2), amp = 3.6 * a, wave = v => 0.7 * sin(v * 0.36 + t * 13 + seed) + 0.45 * sin(v * 0.17 + t * 8 + seed * 3); lots.clear();
    /* 밀리는 만큼(50 위아래), 옅은 빛(200 부터)과 그늘(300 부터)로 나누어 담음 */
    for (let i = 0; i < rows; i++) {
      const up = 1 - i / rows, v = up * tall, k = min(1, up * 6) * min(1, (1 - up) * 2.2), d = round(amp * k * wave(-v)), slim = 0.5 + 0.5 * sin(PI * min(1, up * 0.75 + 0.3)), cut = round((4 + (1 - slim) * wide * 0.5 + 3 * hash(i, seed | 0)) * n), w = ww - cut * 2, Y = Y0 + round(i * 2 * n); if (w < row) continue;
      if (d) put(50 + d, X0 + cut, Y, w, row);
      const c = round(a * k * (wave(-v - 1) - wave(-v + 1)) * 4.2); if (c) put(c > 0 ? 200 + c : 300 - c, X0 + cut + round((4 + round(sin(v * 0.23 + t * 5) * 3)) * n), Y, w - round(8 * n), row);
    }
    /* 피어오르는 결: 가늘고 옅은 빛의 줄이 굽이치며 올라가다 사라짐. 빛은 400, 그 아래 그늘은 500 부터 */
    for (let j = 0; j < 6; j++) {
      const s = t * 0.75 + j / 6 + seed, e = s % 1, v = sin(PI * e), len = round(5 + 5 * hash(j, seed | 0)) * v, mid = round(x + (hash(j, 7 + floor(s)) - 0.5) * wide * 0.55), up = (0.22 + 0.78 * e) * tall; if (len < 2) continue;
      for (let i = -floor(len); i <= len; i++) { const b = round(a * v * (1 - abs(i) / (len + 1)) * 10); if (!b) continue; const X = round((mid + i * 2) * n + M.e), Y = round(round(y - up + 1.7 * sin(i * 0.55 + t * 9 + j)) * n + M.f), h = round(n); put(400 + b, X, Y, row, h); put(500 + b, X, Y + row, row, h); }
    }
    const X = max(0, X0 - round(6 * n)), Y = max(0, Y0), w = min(cv.width, X0 + ww + round(6 * n)) - X, h = min(cv.height, Y0 + round(tall * n)) - Y; if (w <= 0 || h <= 0) return;
    lift(mist, X, Y, w, h); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); for (const [k, q] of lots) if (k < 200) shift(mist.canvas, q, round((k - 50) * n), 0, X, Y, w, h);
    for (const [k, q] of lots) if (k > 200) { g.fillStyle = k < 300 ? `rgba(255,236,205,${(k - 200) / 15})` : k < 400 ? `rgba(30,26,40,${(k - 300) / 20})` : k < 500 ? `rgba(255,244,222,${(k - 400) / 14})` : `rgba(34,30,40,${(k - 500) / 38})`; paint(q); }
    g.restore();
  }
  return {
    push, haze, reach, late, reset() { held = null; },
    /* 화면을 떠서 옮기는 첫 순간의 멈칫함을 미리 치름 */
    warm() { lift(glass, 0, 0, cv.width, cv.height); lift(mist, 0, 0, 480, 520); g.drawImage(glass.canvas, 3, 3, 40, 4, 0, 0, 40, 4); },
  };
}
