// 적 능력치. 속도는 1초에 움직이는 거리, 시간은 초입니다.
// 참고: 라이플 1, 정조준 3, 사벨 1타와 2타 1, 3타 2, 래밍 4의 피해를 줍니다. 주인공 체력은 100입니다.
//
// 공격 속성: 절단 cut(사벨), 총탄 bullet(라이플, 돌려보낸 탄), 충격 impact(정조준, 래밍)
// 죽는 모습: 두 동강 split, 산산조각 shatter, 과부하 폭발 overload
// 보통은 cut은 split, bullet은 shatter, impact는 overload로 죽습니다.
// 다르게 죽는 적만 그 적의 { } 안에 바꿀 것을 적으면 됩니다. 예: death: { cut: 'overload' },
GAME.foes = {
  // 세 발 포탑
  shoot: {
    hp: 3,
    radius: 18,       // 맞는 범위
    space: 90,        // 다른 적이 이보다 가까우면 서로 밀어냄
    speed: 95,
    near: 180,        // 이보다 가까우면 물러남
    far: 270,         // 이보다 멀면 다가옴
    windup: 0.45,     // 쏘기 전 예고
    recover: 0.4,     // 쏜 뒤 멈춰 있는 시간
    cooldown: 1.6,    // 다음 사격까지
    shotSpeed: 300,
    damage: 12,
    stun: 1.2,        // 기절하는 시간
  },
  // 외바퀴 돌격기
  charge: {
    hp: 5,
    radius: 20,
    space: 70,
    speed: 120,
    range: 240,       // 이 거리 안에 들어오면 돌진 준비. 차례를 기다릴 때는 이 거리에서 주위를 돎
    windup: 0.6,      // 돌진 전 예고
    rushSpeed: 620,
    rushTime: 0.45,   // 돌진하는 시간
    recover: 0.7,     // 돌진 뒤 멈춰 있는 시간
    cooldown: 0.4,    // 다시 움직인 뒤 다음 돌진까지
    damage: 25,
    stun: 1.2,
  },
  // 보스: 강화 돌격기
  boss: {
    hp: 40,
    radius: 40,
    half: 0.5,          // 체력이 이 비율 이하가 되면 탈피하고 페이즈 2
    damage: 25,         // 돌진 피해
    shotDamage: 12,     // 탄 피해
    stun: 2.5,          // 돌진을 패링당해 넘어져 있는 시간
    rest: 1,            // 페이즈 1에서 돌진을 마치고 쉬는 시간
    // 페이즈 1의 돌진
    one: {
      rushes: 3,        // 연속 돌진 수. 어느 돌진이든 패링하면 넘어짐
      first: 0.7,       // 첫 돌진 전 겨누는 시간
      again: 0.35,      // 이어지는 돌진 전 겨누는 시간
      speed: 700,
      length: 420,      // 달리는 거리
    },
    // 페이즈 1의 일어서서 사격. 겨눠 쏘는 탄과 부채꼴이 겹침
    shoot: {
      time: 3,
      gap: 0.35,        // 겨눠 쏘는 간격
      speed: 300,
      fanGap: 1,        // 부채꼴 간격
      fan: 7,           // 부채꼴 한 번의 탄 수
      spread: 70,       // 부채꼴 전체 각도
      fanSpeed: 220,
    },
    // 페이즈 2 광폭화
    two: {
      heal: 20,         // 흉폭화 장면이 끝나고 싸움이 다시 시작될 때 기사가 회복하는 체력
      rushes: 5,        // 마지막 하나는 물러났다가 투기장 끝까지 관통
      first: 0.35,      // 겨누는 시간이 first에서 last까지 점점 줄어듦
      last: 0.15,
      speed: 800,
      length: 480,
      shots: 4,         // 돌진 한 번에 양옆으로 뿌리는 탄의 수(한쪽)
      shotSpeed: 200,
      still: 1,         // 마지막 돌진 전 완전히 멈추는 시간
      heat: 2,          // 마지막 돌진 뒤 과열로 멈추는 시간
    },
  },
};
