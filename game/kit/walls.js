/* 돌린 네모(둥근 모서리)로 된 벽: 밀어내기, 움직이기, 빛줄기, 돌아가는 길
     const W = Walls({ boxes: [{ x, y, hw, hd, rr, c, s }], edge: { x0, x1, y0, y1 } });
     const hit = W.move(o, dx, dy, 16); // o.x, o.y 를 옮기고, 부딪혔으면 { x, y 밀려난 쪽, b 벽 }
   네모 하나는 가운데 x y, 반너비 hw, 반깊이 hd, 둥근 테 rr, 돌린 각의 c = cos, s = sin
   boxes 는 읽기만 하므로 게임 중에 더하거나 빼도 됨 */
export const bend = (b, x, y) => { const dx = x - b.x, dy = y - b.y; return [dx * b.c + dy * b.s, dy * b.c - dx * b.s]; };
/* 돌린 네모와 원까지의 거리. 안쪽이면 음수 */
export function gap(b, x, y) {
  const [u, v] = bend(b, x, y), p = Math.abs(u) - b.hw, q = Math.abs(v) - b.hd;
  return (p > 0 || q > 0 ? Math.hypot(Math.max(0, p), Math.max(0, q)) : Math.max(p, q)) - b.rr;
}

/* reach 이보다 먼 벽은 따지지 않음(가로와 세로 거리의 합). 가장 큰 벽보다 커야 함 */
export function Walls({ boxes, edge, reach = 320 }) {
  const { abs, ceil, hypot, max, min, sign } = Math, clamp = (v, a, b) => max(a, min(b, v));
  /* 벽과 가장자리에서 반지름 r 만큼 밀어냄 */
  function pushOut(o, r) {
    let hit = null;
    for (let k = 0; k < 3; k++) {
      let near = null, d = r - 1e-6;
      for (const b of boxes) { if (abs(b.x - o.x) + abs(b.y - o.y) > reach) continue; const q = gap(b, o.x, o.y); if (q < d) { d = q; near = b; } }
      if (!near) break;
      const b = near, [u, v] = bend(b, o.x, o.y), p = abs(u) - b.hw, q = abs(v) - b.hd, su = sign(u) || 1, sv = sign(v) || 1;
      let nu, nv;
      if (p > 0 || q > 0) { nu = max(0, p) * su; nv = max(0, q) * sv; const L = hypot(nu, nv); nu /= L; nv /= L; }
      else if (p > q) { nu = su; nv = 0; } else { nu = 0; nv = sv; }
      hit = { x: nu * b.c - nv * b.s, y: nu * b.s + nv * b.c, b };
      o.x += hit.x * (r - d); o.y += hit.y * (r - d);
    }
    const x = clamp(o.x, edge.x0, edge.x1), y = clamp(o.y, edge.y0, edge.y1);
    if (x !== o.x) hit = { x: sign(x - o.x), y: 0 };
    if (y !== o.y) hit = { x: 0, y: sign(y - o.y) };
    o.x = x; o.y = y;
    return hit;
  }
  function move(o, dx, dy, r) {
    const n = max(1, ceil(hypot(dx, dy) / 8));
    let hit = null;
    for (let i = 0; i < n; i++) { o.x += dx / n; o.y += dy / n; hit = pushOut(o, r) || hit; }
    return hit;
  }
  /* (x, y)에서 (c, s) 쪽으로 far 까지. { t 벽까지의 거리, rock 벽 } */
  function ray(x, y, c, s, far, pad = 0) {
    let best = far, rock = null;
    for (const b of boxes) {
      const m = b.hw + b.hd + b.rr + pad, along = (b.x - x) * c + (b.y - y) * s;
      if (along < -m || along - m > best || abs((b.y - y) * c - (b.x - x) * s) > m) continue;
      for (let t = max(0, along - m); t < best; ) {
        const d = gap(b, x + c * t, y + s * t) - pad;
        if (d < 0.2) { best = t; rock = b; break; }
        t += max(d, 0.4);
      }
    }
    return { t: best, rock };
  }
  /* 두 점 사이를 막은 벽 */
  const block = (ax, ay, bx, by, pad = 0) => { const d = hypot(bx - ax, by - ay) || 1; return ray(ax, ay, (bx - ax) / d, (by - ay) / d, d, pad).rock; };
  /* to 로 가는 길이 막혔으면 벽의 모서리로 돌아가는 [방향x, 방향y, 거리] */
  function steer(e, to, pad = 12, wide = 34, room = 14) {
    const b = block(e.x, e.y, to.x, to.y, pad);
    if (!b) return null;
    const mu = b.hw + b.rr + wide, mv = b.hd + b.rr + wide;
    let best = null, cost = 1e9;
    for (const [u, w] of [[-mu, -mv], [mu, -mv], [-mu, mv], [mu, mv]]) {
      const x = b.x + u * b.c - w * b.s, y = b.y + u * b.s + w * b.c;
      if (x < edge.x0 || x > edge.x1 || y < edge.y0 || y > edge.y1 || boxes.some(o => o !== b && gap(o, x, y) < room)) continue;
      const d = hypot(x - e.x, y - e.y);
      if (d < 14 || block(e.x, e.y, x, y) === b) continue;
      const v = d + hypot(x - to.x, y - to.y) + (block(x, y, to.x, to.y, pad) === b ? 2 * (b.hw + b.hd) : 0);
      if (v < cost) { cost = v; best = [(x - e.x) / d, (y - e.y) / d, d]; }
    }
    return best;
  }
  return { pushOut, move, ray, block, steer };
}
