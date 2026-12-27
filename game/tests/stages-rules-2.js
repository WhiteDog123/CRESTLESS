// 비주얼 단계의 어떤 조합에서도 오류가 없고 규칙은 그대로인지 (셋으로 나눔, 2)
import { rules } from './_stages.js';
export default function (G) { rules(G, 1, 3); }
