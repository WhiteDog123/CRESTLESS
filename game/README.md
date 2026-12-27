# CRESTLESS 본게임

본게임과 프로토타입이 같은 코드를 씁니다. 여기서 고치면 양쪽에 함께 반영됩니다.
설치할 것은 없습니다. `node game/tools/serve.mjs` 를 켜고 `http://127.0.0.1:5320` 을 엽니다.

| 주소 | 내용 |
|---|---|
| `/` | 본게임. 화면 아래 단추와 치트키로 원하는 구간부터 시작 |
| `/?scene=boss` | 보스전만 |
| `/?scene=teach-parry` | 튜토리얼의 패링 차례만 되풀이. 허수아비를 때리면 쇠추가 돌아오고 패링했을 때만 크게 터짐(`data/teach.js` 의 `counter`) |
| `/?scene=teach` | 튜토리얼만. 착지부터, 열 때마다 처음 하는 사람(본게임은 해낸 것을 브라우저에 적어 두고 다음에는 보이지 않음) |
| `/?scene=effects` | 규칙을 끄고 파괴 효과만 |

## 폴더

| 폴더 | 내용 |
|---|---|
| `kit/` | 다른 게임에서도 쓰는 모듈. 게임을 모름. 목록과 가져다 쓰는 예는 [kit/README.md](kit/README.md) |
| `src/` | 이 게임. `battle.js` 는 싸움 한 벌(기사, 적, 규칙, 그림), `main.js` 는 거기에 소리, 이야기, 입력을 더한 본게임 |
| `data/` | 수치 |
| `tools/`, `tests/`, `release/`, `scenes/` | 도구, 검사, 공개판에서만 쓰는 파일, 구간 프로토타입 |

## 무엇을 고칠 때 어디를 여는가

| 바꿀 것 | 파일 |
|---|---|
| 주인공의 속도, 피해, 패링 시간 | `data/player.js` |
| 적과 보스의 체력, 피해, 시간 | `data/foes.js` |
| 웨이브의 적 수와 순서 | `data/waves.js` |
| 아레나의 바위와 풀 | `data/map.js` |
| 포탑, 돌격기의 행동 | `src/foes/turret.js`, `roller.js` (공통 동작은 `common.js`) |
| 보스 | `src/boss/` fight 공격과 순서, scenes 등장, look 모습, core 피해와 공통 |
| 주인공의 조작과 무기 | `src/play/player.js`, `combat.js`, `src/input.js`. 누르면 커서를 화면 안에 붙잡고 Esc 로 풀림(`kit/input.js` 의 lock) |
| 쓰러진 뒤 다시 시작하는 곳 | `src/play/waves.js`. 보통은 그 웨이브의 처음이고, `mark(f)` 로 체크포인트를 적으면 거기부터(보스의 흉폭화가 씀) |
| 빛, 먼지, 발자국의 수치와 비주얼 단계 스위치 | `data/look.js` |
| 모델과 자세 | `src/art/` (게임 규칙을 불러오지 않음) |
| 상자 모델을 도트로 그리는 그림판 | `kit/raster.js` 하나이고, 이 게임의 재료로 묶은 것이 `src/art/raster.js`. 시작 화면의 올려다본 기사도 눈(eye)만 바꿔 같은 것을 씀(`src/story/lens.js`) |
| 불꽃, 연기, 잔해 | `src/fx/` |
| 적이 터지는 순간과 보스의 최후 | `src/fx/blast.js` (불꽃 그림은 `src/art/fire.js`) |
| 사벨의 궤적, 잘린 풀 | `src/fx/saber.js` |
| 조준 사격의 창과 갈라지는 땅 | `src/fx/shot.js` (기사의 반동은 `src/art/hero-poses.js`) |
| 패링의 한순간 | `src/fx/parry.js` |
| 기사가 맞고 막는 순간 | `src/fx/hit.js` (꺾이는 자세는 `src/art/hero-poses.js`) |
| 늦은 패링의 되감기 | `src/fx/late.js` |
| 보스의 무게: 눌리는 몸, 갈라지는 땅과 풀 | `src/fx/weight.js` |
| 라이플 일반 사격: 총구, 날아가는 탄, 맞은 자리 | `src/fx/rifle.js`, 총신이 튀는 자세는 `src/art/hero-poses.js` 의 jolted. 적에게 맞은 자리는 impact 가 켜져 있으면 그쪽이 탄이 닿을 때 그림 |
| 맞은 적: 뻗는 조각, 꺾이는 몸, 남는 상처 | `src/fx/impact.js` 언제 무엇으로 맞았는지, `src/art/wounds.js` 자세와 상처의 그림, `holes.js` 총상. 적마다 다른 값은 부품의 `wounds` |
| 서 있는 기사의 숨과 몸짓, 장갑의 결 | `src/art/life.js` (멈출 때의 김은 `src/fx/life.js`) |
| 적의 착지: 파이는 땅, 내려앉았다 일어서는 몸 | `src/fx/arrive.js` 언제 닿는지와 땅과 풀, `src/art/settle.js` 자세 (적마다 다른 값은 `src/foes/` 의 `settle`, `crater`. 기사의 착지는 `src/story/land.js`) |
| 대시: 남는 세 장면, 박찬 땅과 닿은 땅 | `src/fx/dash.js` (자세는 `src/art/dash.js`) |
| 충격파가 화면을 미는 고리, 밀리는 풀과 자갈, 아지랑이 | `src/fx/heat.js` (어디서 얼마나 세게 터졌는지는 `src/fx/bang.js` 한 곳. 패링에도 낼지는 `data/look.js` 의 heat 의 parry) |
| 강한 빛의 번짐과 긴 그림자 | `src/fx/glare.js` (어디서 터졌는지는 heat 와 함께 `src/fx/bang.js`) |
| 싸운 자리에 남는 껍데기, 그을음, 누운 풀 | `src/fx/remains.js` |
| 보스와 래밍에 무너지는 벽 | `src/fx/crumble.js` 언제 무너지고 돌이 어떻게 나는지, `src/view/broken.js` 부서진 벽과 땅의 그림 |
| 바람의 물결, 웨이브 사이의 고요 | `src/fx/wind.js` |
| 래밍: 준비되면 앞세우는 어깨와 금색으로 바뀌는 분사, 불씨, 빛. 눌린 공기, 갈라지고 솟는 땅 | `src/fx/ram.js` (자세는 `src/art/ram.js`, 금색 불씨는 `src/fx/ground.js` 의 GILT, 땅에 비치는 빛은 `src/view/lamps.js` 의 RAM) |
| 부스트, 발걸음, 멈출 때의 흙먼지와 자국 | `src/fx/tread.js` 언제 내는지, `ground.js` 그리기와 사라짐 |
| 하늘과 구름, 불빛, 벽과 갑옷에 드는 빛 | `src/view/` sky, lamps, light, land, 캐릭터가 받는 빛은 bodylight. 빛으로 칠하는 바탕은 `kit/raster.js`, 불빛의 지도는 `kit/lamps.js` |
| 배경의 깊이: 풀밭, 왕궁, 석상, 앞을 스치는 폐허 | `src/view/depth.js`, 풀을 어디에 심는지는 `field.js` (풀 모양은 `src/art/meadow.js`, 왕궁과 석상은 `src/art/palace.js`) |
| 카메라 | `src/play/step.js` 의 lens, 속도에 답하는 카메라는 `chase.js` (수치는 `data/look.js` 의 chase), 모니터 도트에 맞추기는 `src/view/brush.js` 의 stick |
| 화면에 그리는 순서, 옛 아래쪽 띠 | `src/view/draw.js` |
| 적의 밝은 등판과 둘레 | `src/art/foe.js` (색은 `src/foes/` 의 `skin`) |
| 돌격기와 보스의 돌진 예고 | `src/fx/lane.js`. 길이, 폭, 때는 `src/foes/roller.js` 와 `src/boss/look.js` 의 `beam` (펼쳐지는 뿔은 `src/art/roller.js`) |
| 화면의 크기, 도트를 모니터 도트의 정수배로 맞추기 | `src/view/screen.js` |
| 시작 화면, 착지, 엔딩 | `src/story/` index 순서와 클릭, crack(누르기 전의 어두운 화면), logo, title, land, light(보스가 터진 뒤 빛이 찰 때까지), dawn 장면마다 하나. 커서와 누르라는 마우스 그림은 index 의 guide, palace 배경, mark 로고 |
| 튜토리얼의 잔상과 연습용 허수아비 | `src/teach/` index 때와 해냄, acts 동작과 키, ghost 몸, aim 라이플 시범의 조준원, 키 그림은 `src/view/keys.js`(시작 화면의 마우스 그림도 같은 것), done 해냈을 때 박히는 키와 땅의 고리, dummy 허수아비의 자리와 쇠추(모습은 `src/art/dummy.js`). 잔상은 움직이는 기사의 곁을 따라다니고 해낼 때까지 사라지지 않음. 시범을 한 번 다 보이기 전에는 해내도 세지 않음. 진짜 적은 다 배운 뒤에 나옴. 수치는 `data/teach.js`. 움직임은 구워 둔 그림(`tape.js`)이라, 기사의 모습이나 자세를 바꾸면 `node game/tools/ghost.mjs` 로 다시 구움 |
| 치트키 | `src/cheat.js` |
| 커서, 발밑의 체력 호, 재장전 | `src/view/hud.js` (총의 옆판은 `src/art/hero-model.js` 의 vent) |
| 소리의 크기, 적마다 나는 소리, 음악의 층 | `data/sound.js` |
| 소리가 나는 때 | `src/sound/watch.js` (재생과 음악은 `kit/sound.js`, 이 게임의 소리로 묶은 것은 `engine.js`, 뜰의 울림은 `kit/room.js`, 단계는 `stages.js`, 크기 막대는 `index.js`) |

## 치트키 (확인용)

| 키 | 하는 일 |
|---|---|
| `[` `]` | 이전, 다음 구간: 첫 화면, 시작 화면, 착지, 웨이브 1~4, 보스, 보스 흉폭화, 보스의 최후, 엔딩 |
| `I` | 무적. 맞는 모습은 그대로이고 체력만 줄지 않음 |
| `K` | 지금 웨이브 끝내기 |
| `H` `J` | 체력 채우기(쓰러졌으면 일어남), 25 줄이기 |
| `O` `P` | 느리게(1/4배), 빠르게(3배) |
| `L` | 적 멈추기 |

`scenes/main.js` 의 `cheats: true` 를 지우면 단추까지 함께 사라집니다.

## 넣기, 빼기, 바꿔 끼우기

부품은 `src/core/registry.js` 의 네 곳에 이름으로 꽂힙니다.

- `FOES` 적의 종류
- `STEPS` 한 프레임의 규칙: waves, wear, turns, foes, shots, boss, clear, bits, wrecks, ground, effects, sky
- `TIME` 시간의 빠르기. 화면의 시간을 받아 곱할 값을 돌려줌. 보통은 비어 있음
- `LAYERS` 화면의 층: ground, depth, air, screen 아래에 이름별로

**비주얼 단계**: `STAGES`(`src/core/stages.js`)의 light, boost, step, skid, blast, saber, shot, parry, hit, late, sharp, foe, lane, weight, chase, smooth, wing, strike, hud, depth, life, arrive, dash, heat, glare, impact, rifle, remains, crumble, wind, ram 를 각각 끌 수 있고, 모두 끄면 개선 전의 그림입니다. 기본값은 `data/look.js` 의 `stages`, 게임 중에는 `GAME.dev.STAGES.light = false` 처럼 바꾸며 곧바로 보입니다. depth 는 light 가 켜져 있을 때만 보이고, 켜져 있으면 뜰의 위쪽 끝에서 카메라가 담 너머까지 올라가므로 그곳에서만 적이 화면 안에 있는지의 판정도 함께 옮겨 갑니다. 새 단계도 여기에 이름을 더하고, 옛 그리기는 지우지 않고 껐을 때 쓰이게 둡니다. 단계는 규칙과 `Math.random` 의 순서를 바꾸지 않아야 합니다. chase 만은 화면이 비추는 자리를 바꾸므로, 화면 안의 적이 먼저 공격하는 순서와 때가 조금 달라집니다(`tests/camera.js`). hud 도 띠가 있던 자리까지 보이는 높이(`VH`)가 늘어 카메라와 적이 화면 안에 드는 때가 달라집니다(`tests/hud.js`). skid 다음에 더한 단계는 저마다 `src/fx/` 의 파일 하나이고 `effects.js` 가 묶습니다. wing 은 기사의 모습이라 `src/art/feather.js` 에, strike 의 자세는 `src/art/strike.js` 에 있습니다. life 도 기사의 모습이라 `src/art/life.js` 에 있고, 몸짓은 서 있을 때(자세가 stand 일 때)에만, 장갑의 결은 light 가 켜져 있을 때만 보입니다. 보스의 등장과 최후 동안에는 숨만 쉬고 새 몸짓을 시작하지 않습니다. 새 그림이 대신하는 옛 고리와 조각은 `S` 에 그대로 두고 `old` 에 단계 이름을 적어 그릴 때만 건너뜁니다.

**구간 프로토타입**: `scenes/이름.js` 를 만들고 `scenes/index.js` 에 한 줄 더합니다. 모든 항목은 생략할 수 있습니다.

```js
export default {
  data: { waves: { list: [{ boss: true }] }, foes: { boss: { hp: 60 } } }, // 이 화면에서만 다른 값. 배열은 통째로 바뀜
  wave: 3,                              // 시작 웨이브
  cheats: true,                         // 치트키와 구간 단추
  opening: true,                        // 시작 화면부터 엔딩까지 이음. 'land' 면 착지부터. 없으면 보스를 이긴 뒤 시작 웨이브로 돌아감
  teach: { save: true },                // 튜토리얼. save 는 해낸 것을 브라우저에 적어 다음에는 보이지 않음. 없으면 불러오지도 않음. 이름이 teach 로 시작하지 않는 검사는 다 해 본 사람으로 시작
  off: { steps: ['waves'] },            // 끌 규칙
  hide: { screen: ['hud'] },            // 뺄 층
  setup(G) { G.LAYERS.screen.hud = () => {}; }, // 다른 부품으로 바꾸기
  start(G) { G.spawn('shoot'); },       // 시작 상태
  frame(G, dt) {},                      // 프레임마다
  buttons: [['단추 이름', G => {}]],
};
```

**새 적**: `data/foes.js` 에 능력치, `src/art/` 에 자세, `src/foes/` 에 행동을 적고 `src/foes/index.js` 에 한 줄 더합니다. 이후 `data/waves.js` 에서 이름을 쓸 수 있습니다. `turret.js` 를 본으로 삼으세요. 내려앉는 자세(`settle`)와 파이는 넓이(`crater`)는 없어도 됩니다.

**적 빼기**: `data/waves.js` 에서 그 이름을 지웁니다.

**소리**: 한 프레임이 끝날 때마다 `src/sound/watch.js` 가 `S` 를 앞 프레임과 견주어 소리를 냅니다. 규칙 코드에서 소리를 부르지 않고, 소리는 `Math.random` 을 쓰지 않습니다. 크기의 배합은 `data/sound.js` 의 `trim` 에 있고, `node game/tools/test.mjs _mix > 기록.txt` 뒤에 `python game/tools/mix.py 기록.txt` 로 자동 전투에서 소리마다 얼마나 자주, 크게 나고 묻히는지 잽니다. 새 적의 소리는 `data/sound.js` 의 `foes` 에 이름을 적습니다. `sound/list.js` 에서 `gone` 이 붙은 소리는 이 저장소에 파일이 없어 나지 않습니다([CREDITS.md](../CREDITS.md)). 같은 이름의 파일을 `sound/` 에 넣고 `gone` 을 지우면 다시 납니다. 음악은 층을 모두 함께 돌리며 크기로 켜고 끕니다.

**소리 개선 단계**: `data/sound.js` 의 `stages` 에 이름이 있고, 끄면 그 부분만 개선 전으로 돌아갑니다. 주소에 `?sound=off` 를 붙이면 모두 끈 소리, `?sound=off,room` 은 뜰의 울림만 켠 소리, `?sound=-tell` 은 패링 신호만 끈 소리입니다. 새 소리의 목록은 `sound/aaa.js` 에 있습니다(합성과 CC0 악기만). `node game/tools/record.mjs 폴더 wave4:45:off,wave4:45:on` 은 자동 전투를 실제 소리 엔진으로 녹음합니다. 장면은 `tests/_rec.js` 에 있습니다.

## 움짤

```
node game/tools/clip.mjs 3                   3웨이브를 여러 번 자동으로 싸우게 해 볼 만한 5초 셋을 고름. 장면을 모은 그림은 tests/out/clip-1~3.png
node game/tools/clip.mjs 3 9:480 폴더/이름     고른 것(씨앗:때)을 이름.gif .mp4 .webm .png(첫 장면) 으로
```

같은 씨앗과 때는 늘 같은 영상이 됩니다. 규칙이나 모습을 바꾸면 달라지니 다시 고릅니다. 싸우는 손과 점수는 `tests/_clip.js`, 다른 게임에도 쓰는 부분은 `kit/clip.js` 와 `kit/tools/clip.mjs` 입니다.

## 공개판

버전은 `src/core/version.js` 한 곳에 있고 시작 화면 오른쪽 아래에 보입니다. 번호를 올릴 때 `CHANGELOG.md` 에도 항목을 적습니다(없으면 만들어지지 않음).

`node game/tools/build.mjs` 가 `game/dist/crestless/` 를 만듭니다. 이 폴더를 웹 서버에 그대로 올리면 됩니다. 수치 막대, 다른 화면 링크, 검사가 빠지고 소리는 묶음 파일이 됩니다. 치트와 소리 조절은 숫자 1 왼쪽의 `` ` `` 키로 여닫는 패널에 있고, 치트키는 패널이 열려 있을 때만 듣습니다. 공개판에서만 쓰는 파일은 `release/` 에 있고, 무엇을 바꿔 끼우는지는 `tools/build.mjs` 의 `SWAP` 에 있습니다. 묶는 도구 esbuild 가 필요합니다(`npm install --no-save esbuild`, 다른 곳에 있으면 `ESBUILD=그 폴더`).

## 검사

```
node game/tools/test.mjs                 전부 (약 1분 40초)
node game/tools/test.mjs boss parry      고른 것만
node game/tools/test.mjs deps kit        파일끼리의 의존 방향, kit 의 모듈이 저마다 혼자 도는지
node game/tools/test.mjs shot:overview   화면을 찍어 tests/out/ 에 저장
node game/tools/test.mjs _same           규칙을 바꾸지 않는 정리를 했을 때, 앞뒤로 돌려 나온 값이 같은지 비교
node game/tools/test.mjs _hash _hash-dark _hash-story   그림을 바꾸지 않는 정리를 했을 때, 스물다섯 장면이 앞뒤로 한 점도 다르지 않은지 비교
GPU=1 node game/tools/test.mjs _live     실제 그래픽 장치로 한 프레임이 걸리는 시간 (다른 작업이 없을 때)
GPU=1 node game/tools/test.mjs _ending-live   보스의 최후부터 시작 화면까지 실제 시간으로 돌리며 멈칫하는 곳
GPU=1 node game/tools/test.mjs _teach-live   튜토리얼을 실제 시간으로 착지부터 첫 웨이브까지
node game/tools/test.mjs _perf           어느 층이 오래 걸리는지
node game/tools/test.mjs _combos-1 _combos-2   비주얼 단계를 하나와 둘씩 켜고 끈 모든 조합(48까지, 새 단계를 더했을 때)
node game/tools/test.mjs _before         비주얼 단계를 모두 끈 그림이 개선 전과 같은지 비교 (모델을 바꾸면 값도 달라짐)
node game/tools/test.mjs _first _first-play   나중에 더한 단계(blast 부터)만 끈 그림이 1차와 같은지 비교
```

화면의 점을 보지 않는 검사는 `blind(G)`(`tests/_kit.js`)로 칠하기를 건너뜁니다. 그리는 코드는 그대로 돌고, 두 배쯤 빠릅니다.

검사 파일은 `tests/` 에 있고, 첫 줄에 `// scene: 이름` 을 적으면 그 화면에서 돕니다. 규칙이나 수치를 일부러 바꿨다면 해당 검사의 기대값도 고칩니다.

## 지킬 것

- `kit/` 는 게임을 모릅니다. 폴더마다 무엇을 불러와도 되는지는 `tools/deps.mjs` 의 표에 있고, 전부 돌리는 검사에 들어 있습니다.
- 파일끼리 서로 불러오지 않습니다(A가 B를, B가 다시 A를). 둘 다 쓰는 것은 `core/` 나 `art/` 로 내립니다.
- 캐릭터를 칠하거나 지울 때는 그림이 든 네모(`LitBuffer.box`) 안만 다룹니다.
- `src/art/` 는 `core/`, `play/`, `view/` 를 불러오지 않습니다. 그래야 캐릭터를 게임 없이 따로 그릴 수 있습니다.
- 적의 종류를 `if (kind === …)` 로 나누지 않습니다. 다른 점은 `FOES` 에 적습니다.
- 수치는 코드가 아니라 `data/` 에 적습니다.
- 게임 화면에 글자로 설명하지 않습니다. 상태는 시각 효과로 보여 줍니다.
