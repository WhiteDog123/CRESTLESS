// 튜토리얼 시험판. 본게임과 같은 부품(src/teach/)을 씁니다. 착지부터 시작하고, 열 때마다 처음 하는 사람입니다.
const from = name => G => { G.Story.quit(); G.restart(0); G.S.weapon = 2; G.Teach.again(name); }, land = who => G => { G.Teach.again(who); G.Story.jump('land'); };
export default {
  opening: 'land', teach: { save: false },
  buttons: [
    ['처음부터', land('move')],
    ['이동', from('move')],
    ['대시', from('dash')],
    ['베기', from('slash')],
    ['패링', from('parry')],
    ['라이플', from('rifle')],
    ["'이미 해 본 사람'으로 시작하기", land('none')],
  ],
};
