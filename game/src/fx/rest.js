/* 싸움이 쉬는 때. 규칙은 읽기만 함 */
import { S, toCome } from '../core/state.js';
/* 마지막 적이 터진 뒤 다음 적이 나올 때까지 */
export const resting = () => !S.foes.length && !toCome() && !S.scene;
