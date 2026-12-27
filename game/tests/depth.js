// 배경의 깊이(depth): 규칙과 벽은 그대로이고, 위쪽에서만 카메라가 담 너머로 올라가며, 앞을 스치는 폐허는 볼 것을 가리면 비치는지
import { HH } from '../src/art/palace.js';
import { Hero } from '../src/art/index.js';
import { K, MH, VH, W, dpr } from '../src/core/config.js';
import { aim, inView } from '../src/core/space.js';
import { deep } from '../src/core/stages.js';
import { drawNear, over, readyDepth, settle, settled } from '../src/view/depth.js';
import { around } from '../src/view/field.js';
import { shiftX, shiftY, snapTo } from '../src/view/brush.js';
import { land } from '../src/view/land.js';
import { kit, F } from './_kit.js';
export default function (G) {
  const { S, STAGES, MW, MH, ROCKS, cv, step, draw, check, note } = G, { calm, run, boss } = kit(G), g = cv.getContext('2d'), look = () => { S.on = true; S.shake = 0; const f = S.t; draw(); draw(); S.t = f; return new Uint32Array(g.getImageData(0, 0, cv.width, cv.height).data.buffer); }, far = (a, b) => { let n = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) n++; return n; };
  for (const k in STAGES) STAGES[k] = k === 'light' || k === 'depth';
  const stand = (x, y, t = 1.2) => { S.x = S.fx = x; S.y = S.fy = y; S.vx = S.vy = S.ox = S.oy = 0; S.mx = 340; S.my = 178; run(t); };
  calm(); S.hold = true; S.foes = []; S.keys.clear(); const walls = JSON.stringify(ROCKS);

  /* 카메라: 위쪽에서만 0보다 올라가고, 끄거나 light 가 꺼지면 곧바로 옛 한계 */
  stand(MW / 2, 1000); check('가운데의 카메라는 그대로', S.cy === over(S.cy) && S.cy > 0, S.cy);
  stand(MW / 2, 100); const up = S.cy; check('위쪽 끝에서 담 너머로 올라감', up < -60 && up >= -132, up); const a = aim(); check('조준점은 보이는 자리와 같음', Math.abs((a.y - S.y) * 0.6 - (S.my + S.cy - S.y * 0.6 + 20)) < 9, a.y);
  for (const [k, name] of [['depth', '끄면'], ['light', 'light 를 끄면']]) { STAGES[k] = false; step(F); check(name + ' 카메라의 한계가 0', S.cy >= 0 && !deep(), S.cy); STAGES[k] = true; step(F); }
  /* 화면에 보이는 위아래가 옮겨 간 만큼만 판정이 달라짐 */
  const seen = cy => { const was = S.cy, list = []; S.cy = cy; for (let y = 90; y < 800; y += 5) if (inView({ x: S.x, y })) list.push(y); S.cy = was; return [list[0], list.at(-1)]; }; note(`화면 안으로 치는 세로 범위: 켬 ${seen(up)}, 끔 ${seen(0)}, 카메라 ${up.toFixed(1)}`);

  /* 켜고 끄기: light 없이는 아무것도 달라지지 않음 */
  settle(); check('다 구움', settled()); stand(MW / 2, 1000); const on = look(), sheet = land().lit; STAGES.depth = false; const off = look(); check('켜면 땅이 달라짐', far(on, off) > 40000, far(on, off)); check('끄면 원래 땅', land().lit !== sheet);
  STAGES.light = false; const dark = look(); STAGES.depth = true; check('light 가 없으면 depth 도 없음', far(dark, look()) === 0); STAGES.light = true; check('다시 켜면 같은 땅을 씀', (draw(), land().lit === sheet));
  check('벽은 그대로', JSON.stringify(ROCKS) === walls);

  /* 난수를 쓰지 않음 */
  const real = Math.random; let used = 0; Math.random = () => { used++; return real(); }; S.foes = []; S.bits = []; for (const [x, y] of [[300, 110], [1790, 940], [1020, 1960]]) { S.x = S.fx = x; S.y = S.fy = y; for (let i = 0; i < 40; i++) { G.lens ? G.lens(F) : 0; S.cy = over(S.cy); readyDepth(); drawNear(); around(x, y, 90); } } Math.random = real; check('난수를 쓰지 않음', used === 0, used);

  /* 아래쪽 끝의 폐허: 그려진 진하기를 엿봄. 벌어지는 일을 가리면 비침 */
  stand(1020, 1960); const put = g.drawImage, a0 = []; const peek = () => { let list = []; g.drawImage = function (im, x, y, ...r) { list.push([im, x - S.cx, y - S.cy, g.globalAlpha]); return put.call(g, im, x, y, ...r); }; try { for (let i = 0; i < 40; i++) { S.t += F; list = []; drawNear(); } } finally { delete g.drawImage; } return list; };
  S.x = 1020; S.y = 1500; const free = peek().filter(q => q[2] < VH - 30); check('아래쪽 끝에서 폐허가 보임', free.length > 0 && free.some(q => q[3] === 1), free.map(q => q[3]).join());
  const [im, px, py] = free.sort((p, q) => p[2] - q[2])[0], X = S.cx + px + im.width / 2, Y = (S.cy + Math.min(VH - 10, py + 40)) / 0.6, same = () => peek().find(q => q[0] === im && Math.abs(q[1] - px) < 9);
  const by = (name, f) => { S.foes = []; S.shots = []; f(); const q = same(); check(name + ' 비침', q && q[3] < 0.3, q && q[3]); S.foes = []; S.shots = []; peek(); };
  const foe = (kind, x, y, o) => { G.spawn(kind); Object.assign(S.foes.at(-1), { x, y, drop: 0 }, o); };
  by('적을 가리면', () => foe('shoot', X, Y, {})); by('돌진 예고를 가리면', () => { const s = X > 1020 ? -1 : 1; foe('charge', X + s * 150, Y, { state: 'wind', face: s > 0 ? Math.PI : 0 }); }); by('탄을 가리면', () => S.shots.push({ x: X, y: Y, vx: 0, vy: 0, mine: false, from: 'shoot', dmg: 1 }));
  { const x = S.x, y = S.y; by('기사를 가리면', () => { S.x = X; S.y = Y; }); S.x = x; S.y = y; } const back = same(); check('비키면 돌아옴', back && back[3] === 1, back && back[3]);

  /* 카메라, 화면의 크기, 아래쪽 표시를 바꾸는 단계와 어떻게 섞여도: 위쪽 끝에서 왕궁이 보이고, 기사가 떨리지 않고, 튀지 않음 */
  const MIX = ['chase', 'smooth', 'hud', 'sharp'], put2 = g.drawImage; S.foes = []; S.shots = []; S.hold = true;
  for (let n = 0; n < 16; n++) {
    MIX.forEach((k, i) => { STAGES[k] = !!(n >> i & 1); }); const name = MIX.filter(k => STAGES[k]).join(', ') || '모두 끔', all = [];
    S.keys.clear(); S.mx = W / 2; stand(MW / 2, 100); draw(); draw();
    g.drawImage = function (im, x, y, ...r) { const m = g.getTransform(); if (im.height === HH && im.width > W) all.push([im.width, Math.round(y + m.f / m.d + HH)]); return put2.call(g, im, x, y, ...r); }; try { draw(); } finally { delete g.drawImage; }
    check(name + ': 위쪽 끝에서 하늘과 왕궁(뒤, 앞)의 밑동이 화면 안에 보임', S.cy < -60 && all.length === 3 && all.every(q => q[1] > 80 && q[1] < VH) && Math.abs(shiftY() - S.cy) * dpr <= 1, JSON.stringify([S.cy, shiftY(), all]));
    /* 위쪽 끝을 옆으로 걷고, 내려갔다 다시 올라감 */
    let bad = [0, 0], out = 0, jump = 0, low = 0, was = null; S.keys.clear(); S.stop = 0;
    for (let i = 0; i < 660; i++) {
      const go = ['KeyD', 'KeyS', 'KeyA', 'KeyW'][Math.floor(i / 165)]; S.keys.clear(); S.keys.add(go); const cy = S.cy, cx = S.cx; step(1 / 165); jump = Math.max(jump, Math.abs(S.cy - cy), Math.abs(S.cx - cx)); low = Math.min(low, S.cy);
      const real = [S.x - Hero.CX - S.cx, S.y * K - Hero.GY - S.cy], at = [snapTo(S.x - Hero.CX) - shiftX(), snapTo(S.y * K - Hero.GY) - shiftY()]; out = Math.max(out, Math.abs(at[0] - real[0]), Math.abs(at[1] - real[1]));
      if (was) [0, 1].forEach(j => { if ((at[j] - was[0][j]) * (real[j] - was[1][j]) < -1e-9) bad[j]++; }); was = [at, real];
    } S.keys.clear();
    check(name + ': 카메라가 튀지 않음', jump < 8 && low < -60 && low >= -132, [jump, low]); check(name + ': 담 너머까지 그대로 따라감', out * dpr <= (STAGES.smooth ? 0.5 : 1) + 1e-6, out * dpr); if (STAGES.smooth) check(name + ': 기사가 거꾸로 떨리지 않음', bad[0] + bad[1] === 0, bad);
    STAGES.depth = false; step(F); draw(); check(name + ': depth 를 끄면 담에서 멈춤', S.cy >= 0 && shiftY() >= 0, S.cy); STAGES.depth = true;
    stand(MW / 2, MH - 40); draw(); check(name + ': 아래쪽 끝의 한계는 그대로', S.cy <= MH * K - VH + 1e-6 && shiftY() <= MH * K - VH + 1, S.cy);
  }
  for (const k of MIX) STAGES[k] = false; draw();

  /* 보스와 어느 구석에서도 오류가 없음 */
  S.hold = false; boss(1); for (const [x, y] of [[60, 110], [1980, 110], [60, 1960], [1980, 1960]]) { S.x = S.fx = x; S.y = S.fy = y; run(0.5, () => { S.hp = 90; draw(); }); check('구석 ' + [x, y], Number.isFinite(S.cy)); }
  for (const k in STAGES) STAGES[k] = true;
}
