// 나중 단계를 켜고 꺼도 규칙이 같음: 처음 네 단계를 켠 채 하나씩 꺼도 (둘로 나눔, 1)
import { without, effects, part } from './_effects.js';
export default function (G) { const e = effects(G); e.rules(part(without(e.n), 0, 2), true); e.end(); }
