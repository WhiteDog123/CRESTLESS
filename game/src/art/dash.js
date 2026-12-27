/* 대시하는 자세(dash 단계). 웅크렸다가 창처럼 뻗고, 날면서 날개를 활짝 편 뒤 두 발로 땅을 붙듦. 부스트로 이어지면 뻗은 채 그대로 넘어감
   무적 시간, 거리, 재사용 시간은 규칙의 것이고 여기서는 모습만 정함. S 의 값과 난수는 건드리지 않음. 땅과 남는 모습은 fx/dash.js */
import { BOOST, legs, pose } from './hero-poses.js';
import { deg, mix, smooth, wrap } from './sprite.js';
/* run: 지금(또는 마지막) 대시. fx/dash.js 가 적음. { c, s 간 쪽, t 떠난 뒤의 시간, long 걸리는 시간, over 도착한 뒤의 시간(-1이면 아직), at 떠난 때 }. rest 는 view/draw.js 가 data/look.js 의 값을 넣음 */
export const dash = { on: false, run: null, rest: 0.22 };

const FOLD = pose(BOOST, { pel: [-30, 0, 0], tor: [-52, 0, 0], head: [16, 0, 0], jet: [-96, 0], flame: 0.4, calf: 0, lift: 0, push: -9 }, legs(BOOST, [[84, 10, 0], [-58, 6, 0], [-26, 0, 0]], [[46, 14, 0], [-96, 8, 0], [-50, 0, 0]]));
const DART = pose(BOOST, { pel: [-72, 0, 0], tor: [-78, 0, 0], head: [36, 0, 0], jet: [-94, 2], flame: 1.15, lift: 10, wing: 0.3, push: 12 }, legs(BOOST, [[-62, 3, 0], [-70, 2, 0], [-84, 0, 0]], [[-50, 3, 0], [-78, 2, 0], [-84, 0, 0]]));
const FLARE = pose(BOOST, { pel: [-34, 0, 0], tor: [-40, 0, 0], head: [6, 0, 0], jet: [-52, 14], flame: 0.7, lift: 8, wing: 1.15 });
const BRACE = pose(BOOST, { pel: [6, 0, 0], tor: [10, 0, -14], head: [-12, 0, 0], jet: [-16, 34], flame: 0, calf: 0, lift: 0, wing: 1.15, R: { ua: [-26, 44, 0], fa: [20, 26, 0], th: [70, 12, 0], sh: [26, 8, 0], ft: [30, 0, 6] }, L: { ua: [-10, 66, 0], fa: [34, 50, 0], th: [-20, 18, 0], sh: [-88, 10, 0], ft: [-54, 0, -10] } });
const boosting = S => ['Space', 'ShiftLeft', 'ShiftRight'].some(k => S.keys.has(k));

/* 도착한 뒤에 기다리지 않고 원래 자세로 넘기는 것: 쏘기, 베기, 조준, 막기, 튕겨 내기, 맞음 */
const busy = (S, r) => S.swing || S.guard || S.t - S.fireA < 0.35 || r.over >= 0 && (S.rmb || S.parryA >= r.at || S.hurt > 0.05);
/* P: 게임이 정한 자세(yaw 까지 셈한 것), k: 그 이름. → { P 바꾼 자세, v 원래 자세로 풀린 정도 0~1 }. 대시가 아니면 null */
export function dashing(S, P, k) {
  const r = dash.run; if (!dash.on || !r || busy(S, r) || r.over >= 0 && k === 'hurt') return null;
  const way = deg(Math.atan2(r.s, r.c)), own = (Q, v = 0) => ({ v, P: { ...Q, gun: [...P.gun], blade: S.weapon === 2 ? P.blade : Q.blade } }); /* 무기는 원래 들던 대로 */
  if (r.over < 0) {
    const u = r.t / r.long; if (u < 0.29) return own({ ...mix(FOLD, DART, smooth((u - 0.12) / 0.17)), yaw: way });
    return own({ ...(boosting(S) ? DART : u < 0.8 ? mix(DART, FLARE, smooth((u - 0.46) / 0.22)) : mix(FLARE, BRACE, smooth((u - 0.8) / 0.2))), yaw: way });
  }
  const wait = S.boost || S.moving ? 0 : 0.05, long = S.boost || S.moving ? 0.1 : dash.rest; if (r.over >= long) return null;
  const v = smooth((r.over - wait) / (long - wait)); return own(mix({ ...(S.boost ? DART : BRACE), yaw: way }, { ...P, yaw: way + wrap(P.yaw - way) }, v), v);
}
