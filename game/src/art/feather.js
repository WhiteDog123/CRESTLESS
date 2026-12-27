/* 차례로 펴지는 깃: 세 깃이 부채처럼 하나씩 펴지고 거꾸로 하나씩 접힘. 몸이 돌면 바깥 깃부터 안쪽 깃까지 조금씩 늦게 따라 돎
   그림에만 쓰고 S 의 값과 난수는 건드리지 않음. 식으로 바로 풀어서 1초에 몇 번 그려도 같은 길이. 수치는 data/look.js 의 wing */
import { cl, smooth, wrap } from './sprite.js';
const { exp, max, min, abs, sqrt, ceil, sin, cos } = Math, lim = (v, m) => max(-m, min(m, v));
export const feather = { on: false, open: 0.17, close: 0.22, gap: 0.55, follow: [34, 22, 15], flick: 0.85 }, D = feather; /* 게임에서는 view/draw.js 가 data/look.js 의 값을 넣음 */
let last = null; const fan = { 1: { f: 0, m: 0 }, [-1]: { f: 0, m: 0 } }, turn = [0, 1, 2].map(() => ({ x: 0, v: 0 }));

/* 끝에서 살짝 넘쳤다가 자리를 잡음 */
const pop = u => { u = cl(u) - 1; return 1 + 2.7 * u * u * u + 1.7 * u * u; };
const pull = (o, dt, w) => { const z = 0.995, d = w * sqrt(1 - z * z), e = exp(-z * w * dt), c = cos(d * dt), s = sin(d * dt), y = o.x; o.x = e * (y * (c + z * w / d * s) + o.v * s / d); o.v = e * (o.v * (c - z * w / d * s) - y * w * w / d * s); };
const goal = (P, s) => max(0, P.wing + s * P.bank), faceOf = P => P.yaw + P.tor[2] - P.twist;
/* 이 자세로 이미 자리를 잡은 것으로 침 */
export function settle(S, P) { last = { t: S.t, face: faceOf(P), turn: 0 }; for (const o of turn) o.x = o.v = 0; for (const s of [1, -1]) { const g = goal(P, s); fan[s].f = g > 0.06 ? 1 : 0; fan[s].m = g > 0.06 ? g : 0; } }
/* 힘을 모으는 때에는 출렁이지 않고 곧장 자리를 잡아 멈춤 */
const quietOf = (S, k) => k === 'guard' || S.rmb && !(S.dash > 0) && !S.boost && S.t - S.fireA > 0.32 && !S.moving;
/* own: 서서 몸짓을 하는 동안(art/life.js)의 { wing 스스로 편 날개, turn 스스로 비튼 가슴 }. 깃이 그 비틂까지 늦게 따라가지는 않음
   그릴 때마다 부름. 꺼져 있어도 이어서 재므로 켜면 곧바로 맞는 모습. → 깃마다 [펼친 정도, 더 돈 각도], 왼쪽 셋과 오른쪽 셋. 끄면 null */
export function unfold(S, P, k, own = null) {
  if (!last || S.t < last.t || S.t - last.t > 0.2) settle(S, P);
  const dt = S.t - last.t, face = faceOf(P), rush = S.dash > 0 && !S.dead, aim = P.aim > 0 && S.rmb && !(S.t - S.fireA < 0.32), quiet = quietOf(S, k);
  if (dt > 0) {
    const spin = wrap(face - last.face - (own ? own.turn - last.turn : 0)), n = max(1, ceil(dt / 0.004)), e = dt / n;
    for (let i = 0; i < n; i++) {
      const flick = S.boost || rush ? 0 : D.flick * cl((abs(turn[2].x) - 12) / 30); /* 홱 돌아서면 균형을 잡듯 벌어짐 */
      for (const s of [1, -1]) {
        const f = fan[s], g = rush ? 1 : aim ? 0.6 : max(goal(P, s), flick), to = aim ? cl((P.aim - 0.15) / 0.8) : g > 0.06 ? 1 : 0;
        f.f += lim(to - f.f, e / (to > f.f ? D.open : quiet ? D.close / 3 : D.close)); if (g > 0.06) f.m += (g - f.m) * (1 - exp(-e * 45)); else if (!f.f) f.m = 0;
      }
      turn.forEach((o, i) => { o.x -= spin / n; pull(o, e, quiet ? 60 : D.follow[i]); if (abs(o.x) < 4) { o.x -= lim(o.x, 25 * e); if (!o.x) o.v = 0; } o.x = lim(o.x, 62); }); /* 끝에 남는 아주 작은 움직임은 없앰 */
    }
    last.t = S.t; last.face = face; last.turn = own ? own.turn : 0;
    if (own && own.wing > 0.06) for (const s of [1, -1]) { fan[s].f = 1; fan[s].m = max(own.wing, D.flick * cl((abs(turn[2].x) - 12) / 30)); }
  }
  if (!feather.on) return null;
  return [1, -1].flatMap(s => turn.map((o, i) => { const u = fan[s].f * (1 + 2 * D.gap) - i * D.gap, open = max(own ? own.wing : 0, fan[s].m * (P.aim > 0 ? smooth(u) : pop(u))); return [open, lim(o.x, 60) * (1 - 0.5 * cl(open))]; }));
}
