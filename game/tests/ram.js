// 래밍(ram 단계): 들이받고, 뚫고 지나가고, 벽에 막힐 때 켜고 꺼도 규칙과 난수가 같은지, 솟는 땅의 수가 화면의 빠르기와 상관없는지, 끝나면 날개가 제자리로 돌아오는지
import { ram } from '../src/art/ram.js';
import { quaked } from '../src/fx/ram.js';
import { EDGE } from '../src/core/state.js';
import { blind, kit } from './_kit.js';
export default function (G) {
  const { S, STAGES, Hero, step, draw, check, note } = G, { calm } = kit(G), x = Hero.art.getContext('2d'), real = Math.random; for (const k in STAGES) STAGES[k] = !['light', 'sharp', 'depth'].includes(k); Hero.life.slide = 0;
  const grab = () => new Uint32Array(x.getImageData(0, 0, Hero.N, Hero.N).data.buffer), far = (a, b) => { let n = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) n++; return n; };
  /* 바위에 막히지 않고 오른쪽으로 곧게 달릴 수 있는 자리 */
  let SPOT = null, clear = 0; for (let y = 500; y < G.MH - 400; y += 40) for (let px = 200; px < 700; px += 60) { let m = 9e9; for (const d of [-40, 0, 40]) m = Math.min(m, G.ray(px, y + d, 1, 0, 1500).t); if (m > clear) { clear = m; SPOT = [px, y]; } }
  /* 오른쪽으로 부스트해 준비된 채 부딪힘. what: 'foe' 버티는 적, 'kill' 뚫고 지나감, 'wall' 벽, 'none' 도중에 놓음 */
  const go = (...a) => blind(G, () => film(...a)), film = (what, on, hz = 60) => {
    let seed = 1, rolls = 0; Math.random = () => { rolls++; seed = seed * 16807 % 2147483647; return (seed & 0xfffff) / 0x100000; };
    STAGES.ram = on; const F = 1 / hz; calm({ hold: true, foes: [], x: what === 'wall' ? EDGE.x1 - 760 : SPOT[0], y: what === 'wall' ? 1700 : SPOT[1], weapon: 2, stam: 100, vx: 0, vy: 0, run: 0, way: 0, boost: false, pow: 0, dashCd: 0, slide: 0 }); S.t = 100; S.fireA = S.parryA = S.shoveA = S.healA = -9; Hero.A.k = ''; Hero.A.cur = null; S.keys.clear(); S.keys.add('KeyD'); S.keys.add('Space'); G.dash();
    const log = [], pics = []; let e = null, most = 0, hit = -1, slabs = 0, end = 0;
    for (let i = 1; i <= 2.9 * hz; i++) {
      const t = i * F; S.stam = Math.max(S.stam, 30); if (t >= 1.3 && t - F < 1.3 && (what === 'foe' || what === 'kill')) { G.spawn('charge'); e = S.foes[S.foes.length - 1]; Object.assign(e, { x: S.x + 260, y: S.y, drop: 0, face: Math.PI, hp: what === 'kill' ? 1 : 900, state: 'move', cd: 99 }); }
      if (t >= (what === 'none' ? 1.5 : 2.2)) S.keys.clear(); S.mx = S.x - S.cx + 150; S.my = S.y * 0.6 - S.cy - 20; step(F); if (t > 2.6 || i % 4 === 0) draw();
      if (hit < 0 && quaked().hits) { hit = t; slabs = quaked().slabs; } most = Math.max(most, quaked().slabs); log.push([S.x, S.y, S.vx, S.hp, S.pow, S.stam, S.boost, S.stop, S.inv, e && e.hp, e && e.x, rolls].join()); if (t > 2.75) pics.push(grab()); end = t;
    }
    S.keys.clear(); return { log: log.join('|'), pics, hit, most, fan: most - slabs, how: ram.how, x: S.x };
  };
  for (const [what, name] of [['foe', '들이받음'], ['kill', '뚫고 지나감'], ['wall', '벽'], ['none', '놓음']]) {
    const a = go(what, false), b = go(what, true); check(name + ': 규칙과 난수를 쓴 수가 같음', a.log === b.log, (() => { const p = a.log.split('|'), q = b.log.split('|'), i = p.findIndex((v, k) => v !== q[k]); return [i, p[i], q[i]]; })()); check(name + ': 부딪힌 자리', what === 'none' ? b.hit < 0 : b.hit > 0, b.hit); check(name + ': 끝나면 날개가 제자리로', b.pics.every((p, i) => far(p, a.pics[i]) <= 2), Math.max(...b.pics.map((p, i) => far(p, a.pics[i])))); note(`${name}: ${b.hit.toFixed(2)}초에 부딪힘, 솟은 땅 가장 많을 때 ${b.most}장, 끝 ${b.how}`);
  }
  { const base = go('foe', true, 60); for (const hz of [30, 144, 165]) { const r = go('foe', true, hz); check(`${hz}번: 솟은 땅의 수가 60번과 비슷함`, Math.abs(r.most - base.most) <= 3, [r.most, base.most]); } }
  /* 켜고 끄면 곧바로, 다시 시작하면 지워짐 */
  go('foe', true); calm(); check('다시 시작하면 지워짐', quaked().slabs + quaked().cracks + quaked().hits === 0 && !ram.ready);
  { const g = G.cv.getContext('2d'), look = () => { S.on = true; S.shake = 0; const f = S.t; draw(); draw(); S.t = f; return new Uint32Array(g.getImageData(0, 0, G.cv.width, G.cv.height).data.buffer); };
    Math.random = () => 0.5; calm({ hold: true, foes: [], x: SPOT[0], y: SPOT[1], stam: 100 }); S.keys.add('KeyD'); S.keys.add('Space'); G.dash(); for (let i = 0; i < 100; i++) { S.stam = 100; step(1 / 60); } Math.random = () => 0.5; for (const k in STAGES) STAGES[k] = false; const none = look(); check('준비된 채 달림', ram.ready); STAGES.ram = true; check('게임 중에 켜면 곧바로 보임', far(look(), none) > 300); STAGES.ram = false; check('끄면 곧바로 옛 그림', far(look(), none) === 0); S.keys.clear(); }
  for (const k in STAGES) STAGES[k] = true; Math.random = real;
}
