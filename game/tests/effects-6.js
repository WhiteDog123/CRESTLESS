// 나중 단계를 켜고 꺼도 규칙이 같음: 처음 네 단계를 끈 채 하나씩 켜도 (둘로 나눔, 2)
import { alone, effects, part } from './_effects.js';
export default function (G) { const e = effects(G); e.rules(part(alone(e.n), 1, 2), false); e.end(); }
