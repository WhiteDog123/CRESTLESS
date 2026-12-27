# CRESTLESS

English | [한국어](README.ko.md) | [日本語](README.ja.md) | [简体中文](README.zh-CN.md)

A quarter-view pixel robot action game. A wandering knight with no crest and no name enters the old palace of a vanished kingdom, where the royal guard machines are still running.

**[Play it in your browser](https://wooju.dev/en/gallery/crestless/)** (PC only, nothing to download)

![The knight fighting in wave 3](docs/crestless-wave3.gif)

Runs in a desktop browser with a keyboard and mouse. It goes from the title screen through a tutorial, four waves and a boss to an ending.

## Run it

You only need [Node.js](https://nodejs.org). There is nothing to install.

```
git clone https://github.com/WhiteDog123/CRESTLESS.git
cd CRESTLESS
node game/tools/serve.mjs
```

Then open <http://127.0.0.1:5320>. This is the development page, so it has tuning sliders and cheat buttons below the game.

## Controls

| Input | Action |
|---|---|
| W A S D | Move |
| Mouse | Aim |
| Space or Shift | Dash. Keep holding to boost, and once the thrusters turn gold, run into an enemy to ram it |
| 1 / 2 | Rifle / beam saber |
| Left click | Shoot or slash |
| Right click (rifle) | Stand still and hold to focus your aim for a stronger shot |
| Right click (saber) | Parry just before a hit lands, hold to guard |
| R | Reload |
| Esc | Release the cursor and pause |

## About the sound

Many sound effects and some music layers are missing here, because their source recordings cannot be redistributed as files. The first waves and the boss fight are noticeably quieter than in the [complete game](https://wooju.dev/en/gallery/crestless/), which you can play in your browser. See [CREDITS.md](CREDITS.md).

## The code

- Plain JavaScript and Canvas, with no libraries and no build step for development.
- `game/kit/` knows nothing about this game. Copy the folder to reuse it in yours.
- `game/data/` holds the numbers: speed, damage, waves and timing.
- [game/README.md](game/README.md) explains where to change what. It is written in Korean, and so are the code comments.

Tests need Microsoft Edge on Windows:

```
node game/tools/test.mjs
```

## License

Code and the included sounds are under the [MIT License](LICENSE). The name CRESTLESS, its logo, characters and story are not included. See [CREDITS.md](CREDITS.md).

This game was made with AI ([Claude Code](https://claude.com/claude-code)). It is finished, and no further development is planned. Read [six things I learned making it in 24 hours](https://wooju.dev/en/thoughts/crestless-in-24-hours/).
