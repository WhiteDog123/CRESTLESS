/* 속도에 답하는 카메라(kit/camera.js, 비주얼 단계 chase). 대시와 부스트에서는 느슨해져 기사가 먼저 튀어 나가고, 멈추면 조금 더 갔다가 한 번에 돌아옴
   자리는 지금 카메라와 같은 S.fx, S.fy, S.ox, S.oy 에 두므로, 게임 중에 켜고 꺼도 튀지 않음 */
import { Chase } from '../../kit/camera.js';
import { DATA, K, calm } from '../core/config.js';
import { P } from '../core/tune.js';
import { STAGES } from '../core/stages.js';
import { S } from '../core/state.js';

const C = Chase(DATA.look.chase, { squash: K });
/* 이 카메라가 켜져 있으면 S.fx, S.fy, S.ox, S.oy 를 옮기고 true. wide, high 커서 쪽으로 치우칠 거리, near 이번 프레임에 다가가는 정도 */
export function chase(dt, wide, high, near) {
  if (!STAGES.chase || calm) { C.stop(); return false; }
  C.follow(dt, S, S, { go: S.dash > 0 || S.boost, top: P.boostMax, wide, high, near }); return true;
}
/* 보스 장면은 기사의 자리에서 시작하므로, 그때까지 뒤처진 만큼을 넘겨 장면 동안 줄어들게 함 */
export const handOver = () => C.handOver(S, S);
