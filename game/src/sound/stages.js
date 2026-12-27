/* 소리 개선의 단계별 스위치. 이름과 기본값은 data/sound.js 의 stages, 모두 끄면 개선 전과 같은 소리
   주소에 붙여 견줌: ?sound=off 모두 끔, ?sound=on 모두 켬, ?sound=off,room,far 이것만 켬, ?sound=-tell 이것만 끔
   효과를 거는 길은 게임을 열 때 한 번 놓으므로 새로 열어야 바뀜 */
import { pick } from '../../kit/registry.js';
import { DATA } from '../core/config.js';

export const ON = { ...DATA.sound.stages };
export const setAll = v => { for (const k in ON) ON[k] = v; };
pick(ON, new URLSearchParams(location.search).get('sound'), k => console.warn('없는 소리 단계입니다: ' + k + '. 있는 이름: ' + Object.keys(ON).join(', ')));
