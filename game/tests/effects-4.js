// 새 단계가 땅에 놓는 자국, 먼지, 흙, 금의 양이 1초에 몇 번 그리든 비슷함
import { effects } from './_effects.js';
export default function (G) { const e = effects(G); e.amounts([1 / 30, 1 / 144, 1 / 165]); e.end(); }
