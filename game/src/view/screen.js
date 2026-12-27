/* 선명한 화면(STAGES.sharp, kit/screen.js). 끄면 config.js 와 style.css 가 정한 예전 크기로 돌아감
   공개판(scene.fill)은 정수배를 지키지 않고 창을 꽉 채움. 한 단계 크게 그린 것을 부드럽게 줄임 */
import { Screen } from '../../kit/screen.js';
import { DATA, H, W, cv, dpr, setDpr } from '../core/config.js';
import { S } from '../core/state.js';
import { STAGES } from '../core/stages.js';

const V = Screen({ cv, width: W, height: H, pen: setDpr, before: dpr, fill: () => DATA.scene.fill });
export const { dotSize } = V;
/* draw 의 맨 앞에서 부름 */
export const fitScreen = () => V.fit(STAGES.sharp);
export const watchScreen = draw => V.watch(() => { if (!S.on) draw(); });
