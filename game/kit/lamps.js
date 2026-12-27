/* 불빛: 움직이는 빛을 모아 작은 지도에 그림. 벽과 몸에 막힌 뒤쪽은 어두움
     const L = Lamps(g, { wide: 704, high: 424 });
     프레임마다: L.begin(); L.add(x, y, 120, [255, 140, 70], 0.8); L.shine(화면 왼쪽, 화면 위, 벽들); const 빛 = L.at(x, y); L.glow(q => 땅 그리기); ... L.halo();
   지도는 화면의 절반 크기라 가벼움. 벽은 walls.js 의 네모와 같은 모양이고, own 이 불의 own 과 같으면 막지 않음 */
const { max, min, floor, round, hypot } = Math;

export function Lamps(g, { wide, high, squash = 0.6 }) {
  const LW = wide / 2, LH = high / 2, SX = 210, SY = 150, sheet = (w, h, read) => { const c = Object.assign(document.createElement('canvas'), { width: w, height: h }); c.x = c.getContext('2d', read ? { willReadFrequently: true } : undefined); c.x.imageSmoothingEnabled = false; return c; };
  let list = [], left = 0, top = 0, map = null, spot, over = null, lit = null, area = null; /* area: 불빛이 닿는 네모 [왼쪽, 위, 오른쪽, 아래] */
  /* 자리 x, y, 높이 z, 반지름 r, 색 c [r, g, b], 세기 a, 주인 own(스스로에게는 비치지 않음), 번짐 halo */
  const add = (x, y, r, c, a, z = 20, own = null, halo = 0) => { if (a > 0.02) list.push({ x, y, r, c, a, z, own, halo }); };
  function shine(X0, Y0, blocks = []) {
    if (!map) { map = sheet(LW, LH, true); spot = sheet(SX * 2, SY * 2, true); }
    left = X0; top = Y0; const m = map.x, px = v => (v - left) / 2, py = v => (v * squash - top) / 2; m.globalCompositeOperation = 'source-over'; m.fillStyle = '#000'; m.fillRect(0, 0, LW, LH); area = null;
    for (const o of list) {
      const X = px(o.x), Y = py(o.y), r = min(200, o.r / 2), R = min(SY - 1, r * squash); if (X + r < 0 || X - r > LW || Y + R < 0 || Y - R > LH) continue;
      const A = area || [LW, LH, 0, 0]; area = [min(A[0], max(0, floor(X - r))), min(A[1], max(0, floor(Y - R))), max(A[2], min(LW, floor(X + r) + 2)), max(A[3], min(LH, floor(Y + R) + 2))];
      const s = spot.x; s.globalCompositeOperation = 'source-over'; const w = Math.ceil(r) + 1, h = Math.ceil(R) + 1; s.clearRect(SX - w, SY - h, w * 2, h * 2); s.save(); s.beginPath(); s.rect(SX - w, SY - h, w * 2, h * 2); s.clip(); s.translate(SX, SY);
      for (let k = 9; k >= 1; k--) { const q = k / 9, v = o.a * 0.92 * (1.11 - q) ** 1.6; s.fillStyle = `rgb(${o.c.map(c => min(255, c * v)).join()})`; s.beginPath(); s.ellipse(0, 0, r * q, r * q * squash, 0, 0, 7); s.fill(); }
      s.globalCompositeOperation = 'destination-out'; s.fillStyle = 'rgba(0,0,0,.86)';
      for (const b of blocks) {
        if (b.own && b.own === o.own) continue; const dx = b.x - o.x, dy = b.y - o.y, d = hypot(dx, dy); if (d - b.hw - b.hd - b.rr > r * 2 || d < 8) continue;
        const a = b.hw + b.rr * 0.8, c = b.hd + b.rr * 0.8, P = [[-a, -c], [a, -c], [a, c], [-a, c]].map(([u, v]) => [dx + u * b.c - v * b.s, dy + u * b.s + v * b.c]), far = v => { const l = 1 + 900 / (hypot(...v) || 1); return [v[0] * l, v[1] * l]; };
        s.beginPath(); /* 네 변이 저마다 뒤로 늘어뜨리는 그림자. 겹쳐도 비지 않게 도는 방향을 맞춤 */
        for (let i = 0; i < 4; i++) { const p = P[i], q = P[(i + 1) % 4], e = far(p), pts = [p, q, far(q), e]; if ((q[0] - p[0]) * (e[1] - p[1]) - (e[0] - p[0]) * (q[1] - p[1]) < 0) pts.reverse(); pts.forEach((v, j) => s[j ? 'lineTo' : 'moveTo'](v[0] / 2, v[1] / 2 * squash)); s.closePath(); }
        s.fill();
      }
      s.restore(); m.globalCompositeOperation = 'lighter'; m.drawImage(spot, SX - w, SY - h, w * 2, h * 2, round(X) - w, round(Y) - h, w * 2, h * 2);
    }
    lit = area && m.getImageData(area[0], area[1], area[2] - area[0], area[3] - area[1]).data; /* 불빛이 닿는 네모만 읽음 */
  }
  /* 땅의 한 점이 받는 불빛 [r, g, b] 0~1. 어두우면 null */
  function at(x, y) {
    const X = round((x - left) / 2), Y = round((y * squash - top) / 2); if (!area || X < area[0] || Y < area[1] || X >= area[2] || Y >= area[3]) return null;
    const i = ((Y - area[1]) * (area[2] - area[0]) + X - area[0]) * 4; return lit[i] + lit[i + 1] + lit[i + 2] < 24 ? null : [lit[i] / 255, lit[i + 1] / 255, lit[i + 2] / 255];
  }
  /* 불빛이 비친 땅을 덧그림. land(q) 는 화면의 (왼쪽, 위)가 (0, 0)에 오게 땅을 그림 */
  function glow(land) {
    if (!area) return; over ||= sheet(wide, high); const q = over.x, [a, b] = area, w = area[2] - a, h = area[3] - b, x = a * 2, y = b * 2; q.save(); q.beginPath(); q.rect(x, y, w * 2, h * 2); q.clip();
    q.fillStyle = '#000'; q.fillRect(x, y, w * 2, h * 2); land(q); q.globalCompositeOperation = 'multiply'; q.drawImage(map, a, b, w, h, x, y, w * 2, h * 2); q.restore();
    g.globalCompositeOperation = 'lighter'; g.drawImage(over, x, y, w * 2, h * 2, left + x, top + y, w * 2, h * 2); g.globalCompositeOperation = 'source-over';
  }
  /* 빛나는 것 둘레의 번짐 */
  function halo() {
    g.globalCompositeOperation = 'lighter';
    for (const o of list) if (o.halo > 3) { const x = round(o.x), y = round(o.y * squash - o.z), c = o.c.join(), a = 0.29 * min(1, o.a); for (const [k, v] of [[1.9, 0.07], [1.2, 0.1], [0.65, 0.15]]) { g.fillStyle = `rgba(${c},${v * a})`; g.beginPath(); g.arc(x, y, o.halo * k, 0, 7); g.fill(); } }
    g.globalCompositeOperation = 'source-over';
  }
  return { begin() { return list = []; }, add, shine, at, glow, halo };
}
/* 화면 가장자리의 어둠. dark(진하기 0~1) */
export function Edge(g, W, H, color = '16,24,44') {
  const edges = new Map();
  return dark => {
    const k = round(dark * 40); let c = edges.get(k);
    if (!c) { c = Object.assign(document.createElement('canvas'), { width: W, height: H }); edges.set(k, c); const x = c.getContext('2d'); x.fillStyle = `rgba(${color},${k / 240})`; for (let i = 1; i <= 7; i++) { const q = 1.24 - i * 0.045; x.beginPath(); x.rect(0, 0, W, H); x.moveTo(W / 2 * (1 + q * 1.02), H / 2); x.ellipse(W / 2, H / 2, W / 2 * q * 1.02, H / 2 * q * 1.16, 0, 0, 7, true); x.fill(); } }
    g.drawImage(c, 0, 0);
  };
}
