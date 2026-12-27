# CRESTLESS

[English](README.md) | [한국어](README.ko.md) | [日本語](README.ja.md) | 简体中文

一款斜俯视角的像素机器人动作游戏。没有纹章也没有名字的流浪骑士，踏入一座已消失王国的旧王宫，那里的近卫兵器仍在运转。

**[在浏览器中直接游玩](https://wooju.dev/zh/gallery/crestless/)**（仅限 PC，无需下载）

![在第 3 波中战斗的骑士](docs/crestless-wave3.gif)

在电脑浏览器中用键盘和鼠标游玩。从标题画面开始，依次是教程、四波敌人、首领战和结局。

## 运行方法

只需要 [Node.js](https://nodejs.org)，无需安装其他东西。

```
git clone https://github.com/WhiteDog123/CRESTLESS.git
cd CRESTLESS
node game/tools/serve.mjs
```

然后打开 <http://127.0.0.1:5320>。这是开发用页面，所以游戏下方有数值滑块和作弊按钮。

## 操作

| 输入 | 动作 |
|---|---|
| W A S D | 移动 |
| 鼠标 | 瞄准 |
| Space 或 Shift | 冲刺。按住不放可持续推进，喷射变为金色后撞上敌人即为冲撞 |
| 1 / 2 | 步枪 / 光束军刀 |
| 左键 | 射击或挥砍 |
| 右键（步枪） | 站定并按住，准星会收拢，射出更强的一枪 |
| 右键（军刀） | 在被击中前一刻按下可弹反，按住则为格挡 |
| R | 装填 |
| Esc | 释放光标并暂停 |

## 关于声音

本仓库缺少许多音效和部分音乐声部，因为所用的录音素材不能以文件形式再次分发。前几波和首领战会比完整版安静得多。声音齐全的完整版可以[在这里直接游玩](https://wooju.dev/zh/gallery/crestless/)。详见 [CREDITS.md](CREDITS.md)。

## 代码

- 使用原生 JavaScript 和 Canvas 编写，不依赖任何库，开发时也无需构建。
- `game/kit/` 是与本游戏无关的通用模块，复制该文件夹即可用于其他游戏。
- `game/data/` 存放速度、伤害、波次和时间等数值。
- [game/README.md](game/README.md) 说明了要改什么该去哪里改。该文档和代码注释均为韩文。

测试需要 Windows 上的 Microsoft Edge：

```
node game/tools/test.mjs
```

## 许可

代码和仓库中包含的声音采用 [MIT 许可证](LICENSE)。CRESTLESS 这一名称及其标志、角色和故事不在许可范围内。详见 [CREDITS.md](CREDITS.md)。

本游戏使用 AI（[Claude Code](https://claude.com/claude-code)）制作。游戏已经完成，没有继续开发的计划。24 小时制作中学到的东西见[制作记](https://wooju.dev/zh/thoughts/crestless-in-24-hours/)。
