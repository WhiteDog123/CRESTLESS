// 튜토리얼의 패링 차례만. 허수아비를 때리면 팔이 한 바퀴 돌아 쇠추가 돌아오고, 패링했을 때만 크게 터집니다. 해내면 처음부터 되풀이합니다.
let begun = false, done = 0;
const again = G => { G.S.weapon = 2; G.Teach.again('parry'); done = 0; };
export default {
  teach: { save: false }, off: { steps: ['waves'] },
  frame(G, dt) {
    if (!begun) { begun = true; again(G); }
    if (G.Teach.done.includes('parry') && !G.S.foes.length && (done += dt) > 1.6) again(G);
  },
  buttons: [['다시', G => { G.restart(0); again(G); }]],
};
