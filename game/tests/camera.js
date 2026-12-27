// 카메라: 속도에 답하는 카메라(chase)와 도트 맞춤(smooth). 끄면 옛 식 그대로인지, 화면의 빠르기와 무관한지, 보스 장면, 쓰러짐, 다시 시작, 켜고 끄기에서 튀지 않는지
import { lens } from '../src/play/step.js';
import { clamp } from '../src/core/space.js';
import { K, MH, MW, VH, W, Z, dpr } from '../src/core/config.js';
import { shiftX, shiftY, snapTo } from '../src/view/brush.js';
import { kit, F } from './_kit.js';
export default function (G) {
  const { S, P, STAGES, Hero, step, check, note, Boss, takeHit } = G, { run, key, calm } = kit(G), { hypot, abs, max, round, min } = Math;
  const free = () => { calm(); S.hold = true; S.foes = []; S.keys.clear(); S.mx = W / 2; S.my = VH / 2; S.stop = S.shake = 0; };
  /* 한 프레임에 화면이 가장 많이 움직인 거리 */
  const most = (t, f, dt = F) => { let top = 0; for (let i = 0; i < round(t / dt); i++) { const x = S.cx, y = S.cy; f && f(i); step(dt); S.hp = max(S.hp, 40); top = max(top, hypot(S.cx - x, S.cy - y)); } return top; };
  const boost = (t = 0.8) => { key('KeyD'); key('Space'); G.dash(); return most(t); };

  /* 끄면 옛 카메라와 끝자리까지 같음 */
  STAGES.chase = false; free(); const o = { fx: S.fx, fy: S.fy, ox: S.ox, oy: S.oy }; let off = 0;
  const old = dt => {
    const amt = (S.weapon === 1 && S.rmb ? P.leanAim : P.lean) / 100, f = 1 - Math.exp(-P.camK * dt), g2 = 1 - Math.exp(-P.camK * 0.6 * dt), go = S.boost ? W * P.lead / 100 + hypot(S.vx, S.vy) / P.camK : 0;
    o.fx += (S.x - o.fx) * f; o.fy += (S.y - o.fy) * f; o.ox += ((S.mx / W * 2 - 1) * amt * W + S.dx * go - o.ox) * g2; o.oy += (clamp(S.my / VH * 2 - 1, -1, 1) * amt * VH + S.dy * go * K - o.oy) * g2;
    if (S.cx !== clamp(o.fx + o.ox - W / 2, 0, MW - W) || S.cy !== clamp(o.fy * K - Z + o.oy - VH / 2, 0, MH * K - VH)) off++;
  };
  key('KeyD'); key('Space'); G.dash(); for (let i = 0; i < 240; i++) { if (i === 60) key('KeyW'); if (i === 100) S.keys.clear(); if (i === 150) S.rmb = true; S.mx = 340 + 200 * Math.sin(i / 20); S.my = 170 + 90 * Math.cos(i / 31); step(F); old(F); }
  check('끄면 옛 카메라 그대로', off === 0, off); STAGES.chase = true;

  /* 정해진 길(대시, 부스트, 꺾기, 멈춤)을 여러 빠르기로. 기사가 화면에 놓이는 자리가 60번과 같아야 함 */
  const path = fps => {
    free(); S.x = MW / 2 - 300; S.fx = S.x; S.fy = S.y; S.ox = S.oy = 0; lens(0); const out = [], dt = 1 / fps, at = t => { const u = clamp(t, 0, 1); return 560 * u + 40 * u * u; }; let n = 1, was = [S.x - S.cx, S.y * K - S.cy];
    for (let i = 1; i <= round(2.4 * fps); i++) { const t = i * dt, go = t <= 1 + 1e-9; S.x = MW / 2 - 300 + at(t); S.y = MH / 2 + (t > 0.5 ? at(min(t, 1)) - at(0.5) : 0) * 0.3; S.vx = go ? 600 : 0; S.vy = 0; S.boost = go; S.dx = 1; S.dy = 0; lens(dt); const now = [S.x - S.cx, S.y * K - S.cy], u = (n * 0.2 - t) / dt + 1; if (u <= 1 + 1e-9) { out.push(was.map((v, j) => v + (now[j] - v) * u)); n++; } was = now; } S.boost = false; return out;
  };
  const base = path(60);
  for (const fps of [30, 90, 144, 165, 240]) { const got = path(fps), d = max(...got.map((v, i) => hypot(v[0] - base[i][0], v[1] - base[i][1]))); note(`${fps}번: 60번과 가장 큰 차이 ${d.toFixed(2)}도트`); check(`${fps}번에서도 같은 카메라`, got.length === base.length && d < 1.5, d); }

  /* 튀어 나가고, 멈추면 정한 시간 안에 멎음. 멎은 뒤에는 조준이 움직이지 않음 */
  free(); run(0.5); boost(0.15); const lag = S.x - S.cx - W / 2; check('대시에서 기사가 먼저 나감', lag > 30, lag); most(0.8); S.keys.clear(); key('Space', false); most(2.2); const x = S.cx, y = S.cy; most(1); check('멈추면 카메라도 멎음', hypot(S.cx - x, S.cy - y) < 0.5, hypot(S.cx - x, S.cy - y));

  /* 튀는지. LIMIT: 부스트 최고 속도로 한 프레임에 가는 거리의 두 배쯤 */
  const LIMIT = 24, jump = (name, v, limit = LIMIT) => { note(`${name}: 한 프레임에 가장 많이 ${v.toFixed(1)}도트`); check(`${name}에서 튀지 않음`, v < limit, v); };
  for (const t of [0.1, 0.25, 0.8]) { free(); run(0.4); boost(t); Boss.enter(); jump(`부스트 ${t}초에 보스 등장`, most(4.5)); }
  for (const t of [0.1, 0.8]) { free(); Boss.enter(); S.scene = null; const e = S.foes[0]; Object.assign(e, { state: 'rest', t: 9, x: S.x + 200, y: S.y - 200, born: S.t }); run(0.3); S.hold = true; boost(t); e.hp = G.KIND.boss.hp * G.KIND.boss.half + 1; Boss.hit(e, 1, 0, 'cut'); check('흉폭화가 시작됨', !!Boss.focus()); jump(`부스트 ${t}초에 흉폭화`, most(5)); }
  for (const v of [false, true]) { STAGES.chase = !v; free(); run(0.4); boost(0.5); STAGES.chase = v; jump(v ? '부스트 중에 켬' : '부스트 중에 끔', most(1), LIMIT * 1.5); } STAGES.chase = true;

  /* 도트 맞춤: 부스트하는 동안 기사가 화면에서 가는 길이 제 길에서 모니터 도트 반 개 넘게 벗어나거나, 거꾸로 떨리지 않는지 */
  const jitter = on => { STAGES.smooth = on; free(); run(0.4); key('KeyD'); key('KeyS'); key('Space'); G.dash(); let bad = 0, far = 0, was = null; for (let i = 0; i < 200; i++) { step(1 / 165); const real = S.x - Hero.CX - S.cx, d = snapTo(S.x - Hero.CX) - shiftX(), e = snapTo(S.y * K - Hero.GY) - shiftY(); far = max(far, abs(d - real), abs(e - (S.y * K - Hero.GY - S.cy))); if (was && (d - was[0]) * (real - was[1]) < 0) bad++; was = [d, real]; } S.keys.clear(); key('Space', false); return { bad, far }; };
  { const was = jitter(false), now = jitter(true); note(`기사가 거꾸로 떨린 프레임: 끔 ${was.bad}, 켬 ${now.bad}`); check('기사가 거꾸로 떨리지 않음', now.bad === 0, was.bad + ' → ' + now.bad); check('어긋남이 모니터 도트 반 개 안', now.far * dpr <= 0.5 + 1e-6 && now.far < was.far, was.far * dpr + ' → ' + now.far * dpr); }
  STAGES.smooth = false; check('smooth 를 끄면 옛 맞춤 그대로', shiftX() === snapTo(S.cx) && shiftY() === snapTo(S.cy)); STAGES.smooth = true;
  S.cx = 0; S.cy = 0; S.x = 60.3; S.y = 130.7; check('맵 왼쪽 위 끝', shiftX() === 0 && shiftY() === 0, [shiftX(), shiftY()].join()); S.cx = MW - W; S.cy = MH * K - VH; S.x = MW - 60.3; S.y = MH - 70.7; check('맵 오른쪽 아래 끝', shiftX() === MW - W && abs(shiftY() - S.cy) < 1e-6, [shiftX(), shiftY()].join());

  /* 쓰러지면 멈추고, 다시 시작하면 단계와 상관없이 같은 자리에서 시작 */
  free(); run(0.3); boost(0.5); S.hp = 3; S.inv = S.dash = 0; S.stop = 0; S.hp = 3; takeHit(0, 99, 45); const dx = S.cx, dy = S.cy; for (let i = 0; i < 60; i++) step(F); check('쓰러지면 카메라가 멈춤', S.dead && S.cx === dx && S.cy === dy, [S.dead, S.cx - dx, S.cy - dy].join());
  const again = on => { STAGES.chase = on; G.restart(0); S.keys.clear(); S.rmb = false; S.mx = W / 2; S.my = VH / 2; step(F); return [S.cx, S.cy, S.fx - S.x]; }, a = again(true), b = again(false); STAGES.chase = true; check('다시 시작하는 자리가 같음', a.every((v, i) => abs(v - b[i]) < 0.01), a + ' / ' + b);
  S.hold = false; S.keys.clear(); key('Space', false);
}
