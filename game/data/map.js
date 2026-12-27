// 맵 배치. 그림과 충돌이 함께 바뀝니다.
//   x는 오른쪽, y는 아래쪽으로 커지고, 주인공은 맵 한가운데(눈 문양)에서 시작합니다.
//   angle  기울기(도). -50에서 50까지. 양수면 오른쪽이 아래로 내려감
//   look   무너진 모양. 숫자를 바꾸면 모양만 달라짐
GAME.map = {
  size: { x: 2040, y: 2000 },
  // 벽. length = 돌 개수(하나에 약 21)
  walls: [
    { x: 420, y: 330, angle: 28, length: 6, look: 3 },
    { x: 770, y: 390, angle: -30, length: 7, look: 4 },
    { x: 1290, y: 350, angle: 34, length: 7, look: 11 },
    { x: 1690, y: 440, angle: -28, length: 7, look: 6 },
    { x: 330, y: 860, angle: -34, length: 7, look: 3 },
    { x: 640, y: 1240, angle: 30, length: 6, look: 11 },
    { x: 1400, y: 1230, angle: -32, length: 7, look: 4 },
    { x: 1730, y: 960, angle: 32, length: 7, look: 6 },
    { x: 500, y: 1680, angle: 26, length: 7, look: 4 },
    { x: 980, y: 1560, angle: -24, length: 6, look: 11 },
    { x: 1540, y: 1700, angle: 34, length: 7, look: 3 },
  ],
  // 서 있는 기둥. height = 쌓인 돌 개수
  columns: [
    { x: 1010, y: 660, height: 4, look: 2 },
    { x: 830, y: 730, height: 2, look: 6 },
    { x: 1270, y: 760, height: 3, look: 2 },
    { x: 740, y: 970, height: 4, look: 6 },
    { x: 1330, y: 960, height: 2, look: 2 },
    { x: 1150, y: 1330, height: 3, look: 6 },
    { x: 260, y: 560, height: 3, look: 2 },
    { x: 1840, y: 700, height: 4, look: 6 },
  ],
  // 쓰러진 기둥
  logs: [
    { x: 560, y: 640, angle: -28, look: 31 },
    { x: 1500, y: 760, angle: 24, look: 33 },
    { x: 1230, y: 1800, angle: -22, look: 35 },
    { x: 250, y: 1580, angle: 25, look: 37 },
  ],
  // 잠든 거대 기계
  giants: [
    { x: 320, y: 1240, angle: 14 },
    { x: 1790, y: 1470, angle: -16 },
    { x: 1030, y: 210, angle: 12 },
  ],
  // 부딪히지 않는 장식
  pebbles: 46,
  grass: 5600,
};
