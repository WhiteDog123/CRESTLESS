// 나중 단계를 둘씩 짝지어 켜거나 꺼도 규칙이 같은지. 마흔여덟으로 나눔(17): 1~24는 처음 네 단계를 켠 채, 25~48은 끈 채
import { effects, pairs, part } from './_effects.js';
export default function (G) { const e = effects(G), i = 17 - 1; e.rules(part(pairs(e.n), i % 24, 24), i < 24); e.end(); }
