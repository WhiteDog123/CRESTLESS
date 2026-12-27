// 1초에 30번, 144번, 165번 그리는 화면에서도 새 단계의 그림이 깨지거나 남지 않음
import { effects } from './_effects.js';
export default function (G) { const e = effects(G); e.speeds([0.033, 1 / 144, 1 / 165]); e.end(); }
