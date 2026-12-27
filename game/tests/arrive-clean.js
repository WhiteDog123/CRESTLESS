// 적의 착지(arrive): 쓰러지고 다시 시작해도, 웨이브를 건너뛰어도, 공중에서 없애도 자세와 자국이 남지 않고, 다시 나오는 적은 처음부터 내려앉는지
import { OVER } from '../src/art/settle.js';
import { craters, crush, dent, fallOf, landingOf } from '../src/fx/arrive.js';
import { load } from '../src/fx/ground.js';
import { sky } from '../src/view/sky.js';
import { kit, F } from './_kit.js';
export default function (G) {
  const { S, STAGES, step, draw, check, hitFoe } = G, { calm, run, mouse } = kit(G), real = Math.random; let seed = 1; Math.random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const down = (kind, x, y, o = {}) => { G.spawn(kind); const e = S.foes.at(-1); Object.assign(e, { x: S.x + x, y: S.y + y, side: 1, cd: 99 }, o); return e; };
  const ready = s => { seed = s; calm({ inv: 99 }); S.hold = true; S.foes = []; S.wrecks = []; S.t = 50; sky.wind = 0; seed = s; }; /* 구름의 자리도 늘 같게 */
  const pic = e => new Uint32Array(e.look.img[0].getContext('2d').getImageData(0, 0, 176, 176).data.buffer), far = (a, b) => { let n = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) n++; return n; };

  /* 남는 것이 없음: 다시 시작, 웨이브 건너뛰기, 공중에서 없애기, 스위치 끄기 */
  const q = { x: 0, y: 0 }, clean = () => !craters().length && !crush(q) && !dent(q) && load('arrive').every(v => !v);
  { ready(5); const e = down('shoot', 100, 0); run(0.7); Object.assign(q, { x: e.x + 10, y: e.y }); check('자국이 있음', craters().length === 1 && dent(q) > 0 && !clean()); G.restart(); check('다시 시작하면 깨끗함', clean()); }
  { ready(5); down('shoot', 100, 0); run(0.7); G.restart(1); check('웨이브를 건너뛰면 깨끗함', clean()); }
  { ready(5); const e = down('charge', 100, 0); run(0.3); e.drop = 0; hitFoe(e, 1e4, 0, 0, 'cut'); run(0.2); check('공중에서 없애면 자국이 없음', !craters().length && !S.foes.length); }
  { ready(5); const e = down('charge', 100, 0); run(0.62); e.stun = 1; draw(); const a = pic(e); STAGES.arrive = false; draw(); draw(); check('넘어지면 평소의 넘어지는 자세', far(a, pic(e)) === 0, far(a, pic(e))); STAGES.arrive = true; }
  /* 적이 내려앉는 도중에 쓰러지고, 클릭하면 그 웨이브의 처음부터. 다시 나오는 적의 착지도 처음부터 */
  for (const late of [0.2, 0.6, 0.8]) {
    ready(5); S.hold = false; G.startWave(1); let n = 0; while (!S.foes.length && n++ < 600) step(F); for (const e of S.foes) e.cd = 99; run(late); const old = S.foes[0], o = landingOf(old), t0 = o && o.t; S.inv = S.dash = 0; S.hp = 1; G.takeHit(0, 999, 0); run(1.2); draw(); const o2 = landingOf(old);
    check(`${late}초에 쓰러지면 자세가 그대로 멈춤`, !!S.dead && (o2 && o2.t) === t0, [S.dead, t0, o2 && o2.t]);
    mouse(0, true); mouse(0, false); check(`${late}초 다시 시작하면 깨끗함`, !S.dead && S.wave === 1 && !S.foes.length && clean()); S.inv = 99; n = 0; while (!S.foes.length && n++ < 600) step(F);
    const e = S.foes[0], from = e.drop; check(`${late}초 다시 떨어짐`, e !== old && from > 0.4 && landingOf(e).t === -from && fallOf(e) > from * 0.9, [from, landingOf(e) && landingOf(e).t]); while (e.drop > 0) step(F); draw(); check(`${late}초 다시 닿음`, craters().length >= 1 && landingOf(e).t < 0.03, craters().length); run(OVER + 0.05); check(`${late}초 다시 일어섬`, landingOf(e) === null); S.hold = true;
  }
  { ready(5); down('shoot', 100, 0); run(8); check('시간이 지나면 깨끗함', clean()); }
  S.hold = false; Math.random = real;
}
