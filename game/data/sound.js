// 소리의 크기와 연결. 크기는 데시벨(dB)로, 6을 더하면 약 두 배, 6을 빼면 약 절반입니다.
GAME.sound = {
  // 소리 개선 단계. false 로 끄면 그 부분만 개선 전으로 돌아갑니다. 주소에 ?sound=off 를 붙이면 모두 끈 소리를 들을 수 있습니다.
  stages: {
    // 또렷하게
    yield: true,   // 예고가 울리면 다른 소리가 비켜 줌
    front: true,   // 위험한 적 둘만 앞에, 나머지는 뒤에
    swish: true,   // 칼이 닿는 순간 휘두르는 소리가 비켜 줌
    lowduck: true, // 보통 타격에는 음악의 저음만 비켜 줌
    light: true,   // 적의 저음을 걷어 냄
    crowd: true,   // 한칼에 여럿을 베면 더 크게
    // 한 장소에
    room: true,    // 모두가 함께 쓰는 뜰의 울림
    far: true,     // 먼 소리는 고음이 깎이고 울림이 많아짐
    wall: true,    // 가까운 담에서 되돌아오는 소리, 풀밭의 스밈
    muffle: true,  // 크게 맞으면 잠깐 먹먹해짐
    // 크고 작게
    arc: true,     // 처음은 작게, 큰 사건은 크게
    gap: true,     // 큰 폭발 직전의 빈틈
    clip: true,    // 부드러운 자르기와 비상용 리미터
    bright: true,  // 음악의 위쪽을 채움
    dark: true,    // 위태로우면 음악이 어두워짐
    // 손맛
    matter: true,  // 맞는 쪽의 재질
    tell: true,    // 막을 수 있는 공격이 닿기 직전의 신호
    chips: true,   // 파편은 멈춤이 풀릴 때
    vary: true,    // 칠 때마다 조금씩 다른 음색
    small: true,   // 작은 스피커에서도 남는 저음
    // 움직임과 보스
    engine: true,  // 부스트: 빠르기와 힘을 나눔
    look: true,    // 깃, 베인 풀, 갈라지는 땅
    settle: true,  // 크게 움직인 뒤 몸체가 자리를 잡음
    shape: true,   // 적마다 모양이 다른 예고와 포탑의 사격
    coming: false, // 다가오는 탄. 신호처럼 들려 끔
    wild: true,    // 흉폭화한 보스의 목소리
    // 음악이 답함
    answer: true,  // 잘 싸우면 음악의 층이 열림
    entry: true,   // 첫 명중에 시작하고 마지막 적에 맺음
    finale: true,  // 보스를 쓰러뜨린 순간의 화음. 끄면 바로 정적
    rest: true,    // 쉬는 동안 바람과 왕궁의 소리
    chain: true,   // 이어 때리면 여운이 한 음씩 오름
    theme: true,   // 보스의 마지막에 시작 화면의 선율
    free: true,    // 다 쓴 음악을 메모리에서 내림
  },
  music: 1,        // 음악 크기의 기본값. 게임 화면 아래 막대로 바꾼 값이 있으면 그것을 씀
  effects: 1,      // 효과음 크기의 기본값
  pan: 0.35,       // 화면의 왼쪽과 오른쪽을 소리로 나누는 정도. 0은 모두 가운데, 1은 완전히 갈라짐
  far: -10,        // 화면에서 멀리 벗어난 소리가 작아지는 정도(dB)
  near: -6,        // 화면 안에서도 기사에게서 먼 적의 소리가 작아지는 정도(dB)
  all: -2,         // 효과음 전체에 더하는 크기(dB)
  // 소리마다 더하거나 뺄 크기(dB). 들려야 할 차례: 위험 예고와 내 공격 > 내가 맞음 > 적의 행동 > 움직임과 부스러기
  trim: {
    // 내 공격과 성공
    rifle: 1, aimShot: 4, crit: 2, swing: 5, hit: 3, spin: 3, heavy: 2, hitCut: 3, hitBullet: 2, hitImpact: 1,
    parry: 3, reflect: 2, reflectHit: 4, ram: 2, killCut: 3, killBullet: 3, killImpact: 2, critReady: 3, reloadDone: 1, reloadStart: 1, lastRound: 1,
    // 피하라는 예고
    turretAim: 3, rollerAim: 2, aim: 4,
    // 내가 맞음
    hurt: 1, wear: -5, block: 1,
    // 적의 행동
    turretShot: -2, rollerRush: -3, rollerCrash: -4, stunned: -4, drop: -5, shove: -2, turretStep: -7, rollerWheel: -4, shotStone: -9, nearMiss: 1,
    // 보스
    rush: -2, bossWall: -4, bossShot: -4, bossFan: -3, sideShots: -6, deflect: 0, bossEngine: -3, bossDrill: -3, rageLoop: -3, plateOff: -1,
    // 움직임과 부스러기
    // 새로 더한 소리
    aimWild: 2, matThin: -3, matThick: -2, matBoss: -1, matStone: -4, chips: -4, tell: 1, incoming: -3, ring: -3, settle: -3, feather: -5, grassCut: -4, groundCrack: -1, palace: 2, closeHit: -3, finale: 1,
    dash: -3, start: -6, loop: -3, brake: -7, turn: -4, wallScrape: -3, wallBump: -2, rockHit: -2, grassBrush: -4, pebbles: -5, scrap: -4, beamStone: -2,
  },
  // 웨이브마다 음악의 층 수. 웨이브가 이보다 많으면 마지막 값을 씀
  layers: [1, 2, 3, 4],
  bossMore: 0.5,   // 보스의 각 단계에서 체력이 이 비율 아래로 내려가면 음악의 층이 하나 더해짐
  // 적이 조금 뒤에 터지는 죽음. 소리 파일의 이 초부터가 폭발이고, 화면에서 불꽃이 터지는 순간에 맞춰 틂
  burst: { split: { id: 'killCut', at: 0.32 }, overload: { id: 'killImpact', at: 0.42 }, break: { id: 'dummyBreak', once: true } }, // once: 불꽃 없이 부서지는 순간 한 번(연습용 허수아비)
  // 보스의 최후: 정적에 깔리는 낮은 울림. 폭발음의 앞부분을 느리게(rate), low(Hz) 아래만, db 만큼 작게, end 초 뒤부터 fade 초에 걸쳐 줄임
  rumble: { rate: 0.5, low: 130, db: -7, end: 0.08, fade: 0.12 },

  /* ---------- 개선 단계의 수치. 크기는 dB, 시간은 초 ---------- */
  yield: { left: 0.3, fx: -4, music: -2 },   // 예고가 이만큼 남으면 낮춤
  back: { db: -6, high: 5500, count: 2 },    // 앞에 세울 적의 수, 뒤에 둔 적의 크기와 남길 고음(Hz)
  swish: { db: -5, time: 0.08 },
  lowduck: { hz: 180, db: -7, time: 0.1 },
  light: { shoot: 200, charge: 110 },        // 적마다 이 아래를 자름(Hz)
  crowd: 1.75,                               // 겹칠 때마다 커지는 크기, 두 번까지
  // 뜰: w h 크기(m), keep 벽이 되돌리는 정도, rt 꼬리, tail 꼬리의 크기, len 길이. all 되돌아오는 전체 크기
  room: { w: 36, h: 30, x: 0.4, y: 0.55, order: 3, keep: 0.72, rt: 1.1, tail: 0.12, len: 0.9, all: 4 },
  // 소리마다 뜰로 보내는 양. 적지 않은 것은 중요한 순서의 값(1 2 3 4)
  send: { layer: [0, -9, -10, -14, -60], grass: -4, far: 5,
    rifle: -7, crit: -6, turretShot: -8, bossShot: -9, bossFan: -8, parry: -11, bang: -8, wallBreak: -8, stepStone: -13, stepGrass: -20, scrap: -12, turretAim: -26, rollerAim: -26, aim: -24, tell: -60, wear: -60, heal: -60, restart: -60, waveStart: -60, waveEnd: -60, reloadStart: -22, reloadDone: -22, lastRound: -22, critReady: -60, aimStart: -60, aimShrink: -60, dryFire: -60, toSabre: -18, toRifle: -22, finale: -60, closeHit: -60, palace: -60, ring: -8 },
  thin: [18000, 5000],                       // 기사 옆과 화면 밖의 고음(Hz)
  wall: { scale: 26, near: 10, db: -7 },     // 화면 몇 점이 1m 인지, 이 거리(m) 안의 담만
  muffle: { hz: 700, wait: 0.15, back: 0.5 },
  arc: { waves: [-3.5, -3, -2.5, -2, -2], big: { wallBreak: 1.5, topple: 1, molt: 3, final: 1, bang: 3.5, finale: 1.5, parry: -1 }, music: [-1.5, -1, -0.5, 0, 0] },
  gap: 0.12,
  clip: { knee: 0.62 },
  bright: { low: [150, -4.5], mid: [3200, -1.5], high: [5500, 5], body: 0.5, all: 0.6 },
  dark: { from: 0.3, hz: 2200 },
  matter: { shoot: 'matThin', charge: 'matThick', boss: 'matBoss' },
  tell: 0.18,                                // 닿기 이만큼 전. 사람이 듣고 누르는 시간과 패링 판정(0.25초)에 맞춤
  chips: 0.07,                               // 이 이상 멈추는 타격만
  vary: { db: 3.5, tuned: 1 },
  small: { ids: ['final', 'bossFall', 'topple', 'hitImpact', 'bang', 'wallBreak', 'molt', 'slam', 'killImpact', 'crash', 'bossWall'], db: 1 },
  engine: { low: [1300, 9000], cruise: 0.45 },
  coming: 230,                               // 이 거리 안의 가장 위험한 탄 하나
  answer: { base: [1, 1, 2, 3], bars: 2, kills: 3, within: 4 }, // 웨이브마다 바탕 층, 열려 있는 마디 수, 이 시간 안에 이만큼 쓰러뜨리면 열림
  entry: 6,                                  // 명중이 없어도 이 마디 뒤에는 열림
  rest: { wind: 3 },
  chain: { steps: [1, 1.1892, 1.3348, 1.4983], within: 1.1 }, // 레 파 솔 라
  heavy: 20,       // 피해가 이 이상이면 무거운 피격음
  // 적마다 다른 소리. 새 적은 여기에 이름을 더하고, 적지 않은 것은 소리가 나지 않음
  //   aim 예고, shot 사격, rush 돌진, step 걸음, wheel 구르는 동안 이어지는 소리, crash 돌진하다 벽에 박음
  foes: {
    shoot: { aim: 'turretAim', shot: 'turretShot', step: 'turretStep' },
    charge: { aim: 'rollerAim', rush: 'rollerRush', wheel: 'rollerWheel', crash: 'rollerCrash' },
  },
};
