// 매 프레임 조금씩 다가가는 그림(그늘에 드나듦, 옅어지는 먼지)이 화면의 빠르기와 상관없이 같은 시간에 바뀌는지
import { ease } from '../src/core/space.js';
import { kit, F } from './_kit.js';
export default function (G) {
  const { S, step, check } = G, { calm } = kit(G);
  /* 90%까지 다가가는 시간. 멈춤(S.stop) 동안에도 이어짐 */
  const time = (k, dt, stop) => { calm(); S.hold = true; S.foes = []; S.stop = stop; let v = 1, t = 0; while (v > 0.1 && t < 3) { step(dt); const was = v; v -= v * ease(k); t += v > 0.1 ? dt : dt * Math.log(was / 0.1) / Math.log(was / v); } S.stop = 0; return t; };
  for (const k of [0.2, 0.22, 0.3]) {
    const base = time(k, F, 0); step(F); check(`60번에서는 그대로 ${k}`, ease(k) === k, ease(k));
    for (const fps of [31, 144, 165]) for (const stop of [0, 9]) { const t = time(k, 1 / fps, stop); check(`${k}: ${fps}번${stop ? ', 멈춤 중' : ''}`, Math.abs(t / base - 1) < 0.1, `${t} / ${base}`); }
  }
  step(0); check('길이가 0인 프레임에서는 그대로 있음', ease(0.2) === 0, ease(0.2)); step(F); S.hold = false;
}
