// 보스전만 떼어 낸 프로토타입. 앞의 네 웨이브 없이 보스부터 시작합니다.
export default {
  data: { waves: { list: [{ boss: true }] } },
  buttons: [
    ['흉폭화 장면 보기', G => G.Boss.demo()],
    ['카메라 확대: 1.5배', (G, button) => {
      const all = [1.5, 1.25, 1], z = all[(all.indexOf(G.S.zoomTo) + 1) % 3];
      G.S.zoomTo = z; button.textContent = '카메라 확대: ' + (z > 1 ? z + '배' : '끔');
    }],
  ],
};
