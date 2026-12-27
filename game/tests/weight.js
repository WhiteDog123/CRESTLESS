// 보스의 무게(fx/weight.js): 켜고 꺼도 규칙이 같고, 끄면 옛 그림이며, 다 끝나면 흔적이 없는지
import { heft } from '../src/fx/weight.js';
import { blind, kit, F } from './_kit.js';
export default function (G) {
  const { S, STAGES, cv, step, draw, check } = G, { boss, calm } = kit(G), g = cv.getContext('2d'), real = Math.random; let seed = 1;
  Math.random = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const pixels = () => { const s = seed; S.on = true; S.shake = 0; draw(); draw(); seed = s; return new Uint32Array(g.getImageData(0, 0, cv.width, cv.height).data.buffer); }, far = (a, b) => a.reduce((n, v, i) => n + (v !== b[i] ? 1 : 0), 0);
  const ready = (phase, o) => { seed = 5; const e = boss(phase, o); S.t = 100; e.v.t = undefined; e.x = 700; e.y = 1815; e.face = 0; S.x = 1150; S.y = 1815; S.hp = 100; seed = 5; return e; }, guard = () => { S.hp = 100; S.inv = 9; S.keys.clear(); };

  /* 규칙: 1, 2단계와 내려앉기, 최후까지. 화면을 그리면서 켠 것과 끈 것을 견줌 */
  const story = (...a) => blind(G, () => tale(...a)), tale = (on, phase) => { STAGES.weight = on; const e = ready(phase), log = []; let n = 0; const go = (t, f) => { for (let i = 0; i < t / F; i++) { guard(); f && f(i); step(F); if (n++ % 9 === 0) { e.look = null; draw(); } /* 보스의 달아오름은 새로 만들 때 바뀌므로 그릴 때마다 만들게 함 */ log.push(JSON.stringify([seed, S.stop, S.shake, e.x, e.y, e.face, e.state, e.t, e.v.tilt, S.shots.map(b => [b.x, b.y]), S.bits.length, S.marks.length, S.wrecks.map(w => w.bits.map(p => [p.x, p.y, p.z, p.r])), S.foes.length])); } }; go(phase === 1 ? 7 : 5); e.stun = 0.8; go(1.5); S.scene = null; G.Boss.hit(e, 99, 0, 'cut'); go(5); return log; };
  for (const phase of [1, 2]) { const a = story(true, phase), b = story(false, phase), i = a.findIndex((v, i) => v !== b[i]); check(`켜고 꺼도 규칙이 같음 ${phase}단계`, i < 0 && a.length > 100, i + ' ' + (a[i] || '').slice(0, 200) + ' / ' + (b[i] || '').slice(0, 200)); }

  /* 켜면 보이고, 끄면 곧바로 옛 그림이며, 물러난 뒤에는 흔적이 없음 */
  for (const light of [true, false]) {
    STAGES.light = light; STAGES.weight = true; const e = ready(1); for (let i = 0; i < 70; i++) { guard(); step(F); } S.shots = []; S.bits = []; const on = pixels(); STAGES.weight = false; for (let i = 0; i < 20; i++) pixels(); const off = pixels(); STAGES.weight = true; check('켜면 보임' + (light ? ' 빛' : ''), far(on, off) > 500, far(on, off)); STAGES.weight = false; pixels(); check('끄면 곧바로 되돌아옴', far(off, pixels()) === 0);
    S.foes = []; S.hold = true; for (let i = 0; i < 330; i++) { guard(); step(F); } for (let i = 0; i < 40; i++) pixels(); /* 벽의 그늘이 다 바뀌기를 기다림 */ STAGES.weight = true; const later = pixels(); STAGES.weight = false; const n = far(later, pixels()); check('다 끝나면 흔적이 없음', n === 0 && !heft().segs && !heft().lumps && !heft().dents, n + JSON.stringify(heft())); S.hold = false;
  }
  STAGES.light = STAGES.weight = true;
  /* 옮겨진 보스는 땅을 파지 않음 */
  { const e = ready(1, { t: 9 }); step(F); e.x = 1500; e.state = 'rush'; e.left = 300; step(F); step(F); check('옮겨진 자리를 잇지 않음', heft().segs < 12, heft().segs); }
  G.restart(); check('다시 시작하면 비워짐', Object.values(heft()).every(v => v === 0), JSON.stringify(heft())); calm(); Math.random = real;
}
