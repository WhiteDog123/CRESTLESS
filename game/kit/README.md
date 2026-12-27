# kit: 다른 게임에서도 쓰는 모듈

이 폴더의 파일은 이 폴더의 파일만 불러오고, CRESTLESS 의 값(`window.GAME`, `DATA`, `S`, `STAGES`)을 모릅니다. 필요한 것은 모두 인자로 받고, 그림판과 소리는 처음 쓸 때 만듭니다. 다른 게임에는 **이 폴더를 통째로 복사**하면 됩니다. 설치할 것은 없습니다.
쓰는 법은 파일마다 머리말에 있고, `tests/kit.js` 에 모듈마다 가장 짧은 쓰임새가 있습니다.

| 파일 | 하는 일 |
|---|---|
| `math.js` | 자르기, 각, 부드러운 변화, 씨앗이 있는 난수와 얼룩 |
| `model.js`, `raster.js` | 상자로 만든 모델, 그것을 도트로 그리는 그림판(면마다의 빛, 그림자, 테두리) |
| `dots.js`, `atlas.js` | 도트로 찍는 선과 고리, 셈으로 그린 작은 그림 묶음 |
| `screen.js`, `input.js`, `loop.js` | 도트를 모니터 도트의 정수배로 맞추기, 키보드와 마우스, 화면마다 도는 것과 고정 시간 걸음 |
| `walls.js`, `camera.js` | 돌린 네모 벽의 충돌과 돌아가는 길, 속도에 답하는 카메라 |
| `traces.js`, `ripple.js` | 땅의 자국, 흙먼지, 흙덩이, 불씨, 금, 풀의 물결 |
| `lamps.js`, `shock.js` | 벽에 막히는 불빛과 화면 가장자리의 어둠, 화면을 미는 충격파와 아지랑이 |
| `sound.js`, `room.js` | 효과음, 이어지는 소리, 층으로 쌓는 음악, 울림 |
| `registry.js` | 이름으로 부품을 빼기, 깊이 순서로 그리기, 글로 단계를 켜고 끄기 |
| `clip.js` | 움짤 찍기: 씨앗을 바꿔 가며 싸우게 해 볼 만한 구간을 고르고, 똑같이 다시 돌려 한 장씩 담기 |
| `mock/` | 시안: 안을 나란히, 고정된 확대 화면과 게임 화면 |
| `tools/` | (node) 서버 `serve`, 화면 없는 브라우저 `edge`, 검사 돌리기 `check`, 공개판 묶기 `build`, 움짤을 gif, mp4, webm 으로 `clip` |

## 가져다 쓰는 예

```js
import { Loop, Beat } from './kit/loop.js';
import { Input } from './kit/input.js';
import { Walls } from './kit/walls.js';

const cv = document.getElementById('game'), g = cv.getContext('2d'), me = { x: 100, y: 100 };
const W = Walls({ boxes: [{ x: 200, y: 150, hw: 40, hd: 12, rr: 4, c: 1, s: 0 }], edge: { x0: 0, x1: 680, y0: 0, y1: 400 } });
const I = Input(cv, { width: 680, height: 400, keys: ['KeyA', 'KeyD'] }), B = Beat(60);

Loop({ on: () => true, frame(dt) {
  for (let n = B.take(dt); n--;) W.move(me, (I.held.has('KeyD') - I.held.has('KeyA')) * 3, 0, 12); // 벽에 막히며 움직임
  g.clearRect(0, 0, 680, 400); g.fillRect(me.x - 12, me.y - 12, 24, 24);
} }).start();
```

이 게임에서는 `src/` 의 얇은 파일이 kit 를 게임의 값으로 묶습니다. 본으로 삼을 것: `src/loop.js`, `src/input.js`, `src/view/screen.js`, `src/core/space.js`, `src/fx/ground.js`, `src/sound/engine.js`.

## 움짤 찍기

게임마다 적을 것은 `Clip` 에 넘기는 네 가지입니다. 이 게임의 것은 `tests/_clip.js`, 부르는 쪽은 `tools/clip.mjs` 입니다.

- `start(luck)` 처음으로 되돌리고, 프레임마다 조작하는 손을 돌려줌
- `step`, `draw` 한 걸음과 한 장. 화면이 스스로 돌지 않고 밖에서 부를 수 있어야 함
- `seen` 그 프레임에 일어난 일, `score` 무엇이 볼 만한지

규칙이 `Math.random` 말고 진짜 시계(`performance.now`)를 쓰면 다시 돌렸을 때 달라집니다.

## 지킬 것

- 이 게임만의 이름, 색, 수치가 필요하면 인자로 받고, 없어도 도는 기본값을 둡니다.
- 새 모듈은 `tests/kit.js` 에 이름과 쓰임새를 더합니다. 빠뜨리거나 kit 밖을 불러오면 `deps` 검사가 실패합니다.
