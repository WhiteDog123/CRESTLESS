// 비주얼 단계를 모두 끄면 개선 전(커밋 e6c65f3)의 그림과 점 하나까지 같은지. 모델이나 규칙을 일부러 바꾼 뒤에는 값이 달라짐
import same from './_same.js';
const WAS = ['boss start 11e9e378', 'wave 2 cc92975b', 'rage abc06abb', 'after 24b480b5', 'normal foes cbd2eeb8', 'die 11408649'];
export default async function (G) {
  for (const k in G.STAGES) G.STAGES[k] = false;
  const got = []; await same({ ...G, note: t => got.push(t) });
  WAS.forEach((w, i) => G.check(w, got[i].startsWith(w + ' '), got[i]));
}
