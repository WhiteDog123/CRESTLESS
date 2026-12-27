/* 속도에 답하는 카메라. 빨리 움직이면 느슨해져 주인공이 먼저 튀어 나가고, 멈추면 조금 더 갔다가 한 번에 돌아옴
     const C = Chase({ loose: 6, firm: 14, over: 0.8, loosen: 0.2, tighten: 0.3, ahead: 60, look: 0.2, home: 0.3 });
     C.follow(dt, cam, who, { go: 달리는 중, top: 가장 빠른 속도 }); // cam.fx, fy 따라가는 자리, ox, oy 비켜 보는 거리
   cam 의 값을 바깥에서 옮기면(다시 시작, 장면) 앞 프레임에 남긴 값과 달라지므로, 그 자리에서 멈춘 채 새로 시작함 */
const { ceil, exp, hypot, max, min, round } = Math, BIT = 0.002; /* 계산을 나누는 시간. 화면의 빠르기와 상관없이 같게 */

/* loose, firm 느슨할 때와 단단할 때의 용수철, over 느슨할 때의 멈춤(1보다 작으면 지나쳤다 돌아옴), loosen, tighten 바뀌는 시간
   ahead 앞을 비추는 거리, look, home 앞을 비추고 돌아오는 시간, far 주인공이 한 번에 이만큼 넘게 옮겨지면 따라가지 않고 다시 잡음 */
export function Chase(Q, { squash = 0.6, far: FAR = 60 } = {}) {
  const c = { on: false, fast: 0, lx: 0, ly: 0, vx: 0, vy: 0, x: 0, y: 0, fx: 0, fy: 0, ox: 0, oy: 0 };
  const same = S => c.on && S.fx === c.fx && S.fy === c.fy && S.ox === c.ox && S.oy === c.oy;
  return {
    /* who { x, y, vx, vy, dx, dy 바라보는 쪽 }. wide, high 커서 쪽으로 치우칠 거리, near 이번 프레임에 그쪽으로 다가가는 정도 */
    follow(dt, cam, who, { go = false, top = Infinity, wide = 0, high = 0, near = 1 } = {}) {
      if (!same(cam)) Object.assign(c, { on: true, fast: 0, lx: 0, ly: 0, vx: 0, vy: 0, x: who.x, y: who.y });
      if (hypot(who.x - c.x, who.y - c.y) > FAR) { c.x = who.x; c.y = who.y; }
      const n = max(1, ceil(dt / BIT)), e = dt / n, v = min(hypot(who.vx, who.vy), top), q = 1 - exp(-e / (go ? Q.look : Q.home));
      const ox = cam.ox - c.lx, oy = cam.oy - c.ly;
      for (let i = 1; i <= n; i++) {
        const x = c.x + (who.x - c.x) * i / n, y = c.y + (who.y - c.y) * i / n;
        c.fast = go ? min(1, c.fast + e / Q.loosen) : max(0, c.fast - e / Q.tighten);
        const w = Q.firm + (Q.loose - Q.firm) * c.fast, z = 1 + (Q.over - 1) * c.fast, far = go ? Q.ahead + 2 * z / w * v : 0; /* 뒤처지는 만큼을 더해 앞을 비춤 */
        c.lx += (who.dx * far - c.lx) * q; c.ly += (who.dy * far * squash - c.ly) * q;
        c.vx += (w * w * (x - cam.fx) - 2 * z * w * c.vx) * e; c.vy += (w * w * (y - cam.fy) - 2 * z * w * c.vy) * e;
        cam.fx += c.vx * e; cam.fy += c.vy * e;
      }
      cam.ox = ox + (wide - ox) * near + c.lx; cam.oy = oy + (high - oy) * near + c.ly;
      Object.assign(c, { x: who.x, y: who.y, fx: cam.fx, fy: cam.fy, ox: cam.ox, oy: cam.oy });
    },
    /* 카메라를 다른 장면에 넘김. 뒤처져 있던 만큼을 ox, oy 로 옮겨 장면 동안 줄어들게 함 */
    handOver(cam, who) { if (same(cam)) { cam.ox += cam.fx - who.x; cam.oy += (cam.fy - who.y) * squash; } c.on = false; },
    stop() { c.on = false; },
  };
}
/* 모니터 도트에 맞춤. dot 은 도트 하나의 크기 */
export const snapTo = (v, dot) => round(v * dot) / dot;
/* 화면을 옮기는 거리 v 를, 주인공이 그려지는 자리 at 에 맞추어 도트에 맞춤. 따로 맞추면 둘의 끝자리가 어긋나 주인공이 한 도트씩 떨림 */
export const stick = (at, v, low, high, dot) => max(snapTo(low, dot), min(snapTo(high, dot), snapTo(at, dot) - snapTo(at - v, dot)));
