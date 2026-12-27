// 나중에 더한 단계(blast 부터)를 모두 끄면 1차(커밋 a8bee49)의 그림과 점 하나까지 같은지. 모델이나 규칙을 일부러 바꾼 뒤에는 값이 달라짐
import same from './_same.js';
const WAS = ['boss start 1a00a8f5', 'wave 2 b5053ba0', 'rage a0ac7e11', 'after bc129479', 'normal foes 11f2cd9e', 'die 6a863839'];
export default async function (G) {
  const T = G.STAGES, FIRST = ['light', 'boost', 'step', 'skid'];
  for (const k in T) T[k] = FIRST.includes(k);
  const got = []; await same({ ...G, note: t => got.push(t) });
  WAS.forEach((w, i) => G.check(w, got[i].startsWith(w + ' '), got[i]));
}
