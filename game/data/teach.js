// 튜토리얼의 수치. 켜는 것은 scenes/ 의 teach: { } 이고, 없으면 이 값은 쓰이지 않습니다.
//   lag      때가 되고 나서 잔상이 나타나기까지(초)
//   wait     시범을 마치고 서서 기다리는 시간(초)
//   side     기사에게서 옆으로 떨어진 거리
//   walk     시범을 본 뒤 이만큼 걸으면 이동을 해낸 것
//   parry    near 쇠추가 이만큼 다가오면 느려지기 시작하고, stop 에서 멈춤. slow 멈추기 전의 가장 느린 빠르기, go 누른 뒤 쇠추가 닿을 때까지의 빠르기, dim 땅이 어두워지는 정도
//   dummy    연습용 허수아비. at 동작마다 기사에게서 솟는 거리, radius 맞는 범위, rise 솟는 시간, sink 자리를 옮길 때 들어가는 시간, spin 패링한 뒤 쇠추에 휘둘리다 부서지기까지, stop 부서지는 순간 멈추는 시간,
//            rest 다음 허수아비까지, lost 쇠추가 닿지 않는 곳에 이만큼 있으면 곁으로 옮겨 솟음
//            ball 쇠추. first 솟고 나서 처음 칠 때까지, again 다시 칠 때까지, wind 치기 앞서 당기는 시간, from 오기 시작하는 거리, speed 다가오는 빠르기, reach 쇠추가 닿는 거리(가까운 쪽, 먼 쪽)
//            counter 패링 허수아비를 때리면 팔이 한 바퀴 돌아 쇠추가 돌아오기까지의 시간(초). 이때 타격은 둔하고, 패링했을 때만 크게 터짐. 0 이면 끔
GAME.teach = {
  lag: { move: 0.8, dash: 0.8, slash: 0.6, rifle: 0.6 },
  wait: 1.1,
  side: 78,
  walk: 40,
  parry: { near: 114, stop: 46, slow: 0.12, go: 0.5, dim: 0.34 },
  dummy: {
    at: { slash: 85, parry: 88, rifle: 230 },
    radius: 18, rise: 0.5, sink: 0.9, spin: 0.4, stop: 0.12, rest: 0.8, lost: 0.8,
    ball: { first: 1, again: 1.4, wind: 0.45, from: 116, speed: 300, reach: [55, 116], counter: 0.45 },
  },
};
