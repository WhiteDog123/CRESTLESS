# CRESTLESS

[English](README.md) | 한국어 | [日本語](README.ja.md) | [简体中文](README.zh-CN.md)

쿼터뷰 픽셀 로봇 액션 게임입니다. 문장도 이름도 없는 떠돌이 기사가, 근위 병기들이 아직도 움직이는 사라진 나라의 옛 왕궁에 들어섭니다. 우리말 이름은 **무문의 기사**입니다.

**[브라우저에서 바로 플레이하기](https://wooju.dev/ko/gallery/crestless/)** (PC 전용, 내려받을 것 없음)

![3웨이브에서 싸우는 기사](docs/crestless-wave3.gif)

PC 브라우저에서 키보드와 마우스로 합니다. 시작 화면부터 튜토리얼, 웨이브 넷, 보스, 엔딩까지 이어집니다.

## 실행하기

[Node.js](https://nodejs.org)만 있으면 됩니다. 따로 설치할 것은 없습니다.

```
git clone https://github.com/WhiteDog123/CRESTLESS.git
cd CRESTLESS
node game/tools/serve.mjs
```

그다음 <http://127.0.0.1:5320>을 엽니다. 개발용 화면이라 게임 아래에 수치 막대와 치트 단추가 있습니다.

## 조작

| 입력 | 동작 |
|---|---|
| W A S D | 이동 |
| 마우스 | 조준 |
| Space 또는 Shift | 대시. 계속 누르면 부스트, 분사가 금색으로 바뀐 뒤 적에게 부딪치면 들이받기 |
| 1 / 2 | 라이플 / 빔 사벨 |
| 왼쪽 클릭 | 사격 또는 베기 |
| 오른쪽 클릭 (라이플) | 멈춰서 누르고 있으면 조준이 모여 더 강하게 쏨 |
| 오른쪽 클릭 (사벨) | 맞기 직전에 누르면 패링, 누르고 있으면 방어 |
| R | 재장전 |
| Esc | 커서를 풀고 멈춤 |

## 소리에 대해

이 저장소에는 많은 효과음과 음악의 일부 층이 빠져 있습니다. 재료로 쓴 녹음을 파일로 다시 나눠 줄 수 없기 때문입니다. 초반 웨이브와 보스전은 완성판보다 눈에 띄게 조용합니다. 소리가 모두 있는 완성판은 [여기에서 바로 플레이](https://wooju.dev/ko/gallery/crestless/)할 수 있습니다. 자세한 것은 [CREDITS.md](CREDITS.md)에 있습니다.

## 코드

- 순수한 JavaScript와 Canvas로 만들었고, 라이브러리가 없으며 개발할 때 빌드도 필요 없습니다.
- `game/kit/`는 이 게임을 모르는 공통 모듈입니다. 폴더를 복사해 다른 게임에 쓸 수 있습니다.
- `game/data/`에 속도, 피해, 웨이브, 시간 같은 수치가 있습니다.
- 무엇을 고칠 때 어디를 여는지는 [game/README.md](game/README.md)에 있습니다.

검사에는 Windows의 Microsoft Edge가 필요합니다.

```
node game/tools/test.mjs
```

## 라이선스

코드와 들어 있는 소리는 [MIT 라이선스](LICENSE)입니다. CRESTLESS라는 이름과 로고, 캐릭터, 이야기는 포함되지 않습니다. 자세한 것은 [CREDITS.md](CREDITS.md)에 있습니다.

이 게임은 AI([Claude Code](https://claude.com/claude-code))로 만들었습니다. 완성된 게임이며, 더 개발할 계획은 없습니다. 24시간 동안 만들며 배운 것은 [제작기](https://wooju.dev/ko/thoughts/crestless-in-24-hours/)에 있습니다.
