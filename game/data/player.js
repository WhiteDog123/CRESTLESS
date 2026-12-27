// 주인공 능력치. 속도는 1초에 움직이는 거리, 시간은 초입니다.
// 게임 화면 아래 막대로 시험해 본 값이 마음에 들면 여기에 옮겨 적으면 됩니다.
GAME.player = {
  // 이동
  speed: 250,
  dashDist: 140,
  dashTime: 0.18,
  dashCool: 0.35,
  boost: 430,         // 부스트 시작 속도
  boostMax: 600,
  turn: 3.5,          // 부스트 중 방향을 트는 빠르기
  ramReady: 0.5,      // 누른 뒤 래밍이 가능해질 때까지
  // 라이플
  magazine: 3,
  reload: 1.2,
  fireGap: 0.4,
  rifleDamage: 1,
  aimedDamage: 3,     // 조준원을 다 모아 쏜 한 발
  hip: 60,            // 조준하지 않을 때 퍼짐
  shrink: 0.5,        // 조준원이 모이는 시간
  grow: 3,            // 움직이면 조준원이 커지는 정도
  mouse: 1,           // 마우스를 흔들면 조준원이 커지는 정도
  aimMove: 0.6,       // 조준 중 이동 속도 배율
  // 사벨
  swing: 1,           // 휘두르는 빠르기 배율
  spin: 1,            // 회전하는 3타의 시간
  slashDamage: 1,     // 1타와 2타
  spinDamage: 2,      // 3타
  // 패링
  parry: 0.25,        // 닿기 전 이만큼 먼저 눌러도 성공
  parryLate: 0.1,     // 닿은 뒤 이만큼 늦게 눌러도 성공(피해 취소)
  parryAgain: 0.3,    // 다시 누를 때까지 기다리는 시간
  reflectDamage: 3,   // 돌려보낸 탄의 피해
  reflectSpeed: 620,
  // 래밍
  ram: 4,
  // 카메라
  lean: 20,           // 커서 쪽으로 치우치는 정도(%)
  leanAim: 35,        // 조준 중
  lead: 10,           // 부스트할 때 앞쪽
  camK: 10,           // 따라오는 빠르기
};
