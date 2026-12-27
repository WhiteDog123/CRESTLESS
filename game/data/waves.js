// 웨이브 구성. 숫자를 고치고 저장한 뒤 게임 화면을 새로고침하면 바뀝니다.
//   heal   새 웨이브가 시작될 때 회복하는 체력
//   rest   웨이브를 끝낸 뒤 다음 웨이브까지 쉬는 시간(초)
//   max    한꺼번에 나와 있을 수 있는 적의 수
//   gap    적이 하나씩 나오는 간격(초)
//   spawn  나올 적의 총 수. shoot = 세 발 포탑, charge = 외바퀴 돌격기. 순서는 무작위
//   boss   true로 적으면 보스만 나오는 웨이브. 다른 항목은 적지 않음
//   attack 동시에 공격할 수 있는 적의 수. 나머지는 차례를 기다리며 움직임. 적이 한가해 보이면 올리세요
GAME.waves = {
  heal: 20,
  rest: 2,
  list: [
    { max: 8, gap: 1, spawn: { shoot: 6, charge: 0 }, attack: { shoot: 1, charge: 0 } },
    { max: 8, gap: 1, spawn: { shoot: 2, charge: 6 }, attack: { shoot: 1, charge: 1 } },
    { max: 8, gap: 1, spawn: { shoot: 5, charge: 7 }, attack: { shoot: 2, charge: 1 } },
    { max: 8, gap: 1, spawn: { shoot: 7, charge: 9 }, attack: { shoot: 2, charge: 2 } },
    { boss: true },  // 보스는 혼자 나옴
  ],
};
