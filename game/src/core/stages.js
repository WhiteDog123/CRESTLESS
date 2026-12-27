/* 비주얼 개선의 단계별 스위치. 그릴 때마다 읽으므로 게임 중에 바꿔도 바로 보임. 기본값은 data/look.js
   모두 끄면 개선 전의 그림. 새 단계는 data/look.js 의 stages 에 이름을 더하고, 그리는 곳에서 STAGES.이름 을 봄
   규칙과 난수(Math.random)는 단계와 상관없이 늘 같아야 함 */
import { BAND, DATA, H, setVH } from './config.js';

export const STAGES = { ...DATA.look.stages };
/* 효과의 old 에 적힌 단계(하나, 또는 여럿)가 하나라도 켜져 있으면 새 그림이 대신하므로 그리지 않음 */
export const replaced = ({ old }) => !!old && (typeof old === 'string' ? STAGES[old] : old.some(k => STAGES[k]));
/* 배경의 깊이는 낮의 빛 위에서만 */
export const deep = () => STAGES.depth && STAGES.light;
/* 옛 그림 위에 스스로 빛과 먼지를 얹는 화면을 위해 모두 끔 */
if (DATA.sceneName === 'look') for (const k in STAGES) STAGES[k] = false;
/* 아래 띠가 있고 없음에 따라 보이는 높이를 맞춤. 규칙과 그리기를 시작할 때 부름 */
let bare = false;
export function fitView() { if (bare !== STAGES.hud) setVH(H - ((bare = STAGES.hud) ? 0 : BAND)); }
