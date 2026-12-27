/* 잔상이 보이는 동작. 움직임은 tape.js 의 그림이고, 때는 그것을 굽는 tests/shots/ghost.js 와 같음
   long 시범의 길이, hint 기다리는 동안 살짝 눌러 보이는 키, last 해냈을 때 피어오르는 자세, keys(t) 그 시각의 키 그림 [이름, 가로 칸, 세로 칸, 눌림, 눌린 채 찬 정도]
   back 걸은 끝이 제자리가 되게 그만큼 뒤에서 시작함
   apart 키 그림이 넓어 기사를 가리지 않게 바깥쪽으로 미는 거리
   armed 이미 그 무기를 들고 있으면 시범을 시작하는 때와 그때의 hint */
const walk = t => t > 0.25 && t < 0.95, CUTS = [0.25, 0.6, 0.95], GUN = { aim: 0.6, walk: [0.75, 1.4], fire: 2.3 }; /* 조준하고, 걷고, 쏘는 때 */
export const ACTS = {
  move: { long: 1.3, hint: 0.5, last: 0.45, keys: t => [['W', 0, -1, 0], ['A', -1, 0, 0], ['S', 0, 0, walk(t)], ['D', 1, 0, walk(t)]] },
  dash: { long: 1, hint: 0.3, last: 0.32, keys: t => [['space', 0, 0, t > 0.22 && t < 0.36]] },
  slash: { long: 1.65, hint: 0.3, last: 1.05, cuts: CUTS, keys: t => [['mouse', 0, 0, CUTS.some(c => t > c && t < c + 0.14) ? 'L' : '']] },
  parry: { long: 0.42, hint: 0.4, last: 0.41, keys: t => [['mouse', 0, 0, t > 0.3 ? 'R' : '']] },
  /* 조준한 채 걷다가 멈추고, 모아서 쏨. 걷는 쪽은 바라보는 쪽과 상관없이 언제나 D */
  rifle: { long: 2.9, hint: 0.3, last: 2.35, armed: { weapon: 1, from: 0.55, hint: 1.9 }, slant: true, back: true, apart: 30, ...GUN, keys: t => t < 0.55 ? [['1', 0, 0, t > 0.22 && t < 0.4]] : [['W', -1.4, -1, 0], ['A', -2.4, 0, 0], ['S', -1.4, 0, 0], ['D', -0.4, 0, t > GUN.walk[0] && t < GUN.walk[1]], ['mouse', 1.4, 0, (t > GUN.aim && t < GUN.fire + 0.25 ? 'R' : '') + (t > GUN.fire - 0.02 && t < GUN.fire + 0.12 ? 'L' : '')]] },
};
/* 라이플을 들고 있으면 먼저 사벨로 바꾸는 키를 보임 */
export const swap = lit => [['2', 0, 0, lit]];
