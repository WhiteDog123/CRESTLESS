# CRESTLESS

[English](README.md) | [한국어](README.ko.md) | 日本語 | [简体中文](README.zh-CN.md)

クォータービューのピクセルロボットアクションゲームです。紋章も名前もない放浪の騎士が、近衛の無人兵器が今も動き続ける、滅びた国の古い王宮に足を踏み入れます。

**[ブラウザですぐに遊ぶ](https://wooju.dev/ja/gallery/crestless/)**（PC専用、ダウンロード不要）

![ウェーブ3で戦う騎士](docs/crestless-wave3.gif)

PCのブラウザで、キーボードとマウスを使って遊びます。タイトル画面からチュートリアル、4つのウェーブ、ボス、エンディングまで続きます。

## 実行方法

必要なのは[Node.js](https://nodejs.org)だけです。ほかにインストールするものはありません。

```
git clone https://github.com/WhiteDog123/CRESTLESS.git
cd CRESTLESS
node game/tools/serve.mjs
```

続いて <http://127.0.0.1:5320> を開きます。開発用の画面なので、ゲームの下に数値調整のスライダーとチートボタンがあります。

## 操作

| 入力 | 動作 |
|---|---|
| W A S D | 移動 |
| マウス | 照準 |
| Space または Shift | ダッシュ。押し続けるとブースト、噴射が金色に変わってから敵にぶつかると体当たり |
| 1 / 2 | ライフル / ビームサーベル |
| 左クリック | 射撃または斬撃 |
| 右クリック（ライフル） | 立ち止まって押し続けると照準が絞られ、より強い一発を撃てる |
| 右クリック（サーベル） | 攻撃が当たる直前に押すとパリィ、押し続けるとガード |
| R | リロード |
| Esc | カーソルを解放して一時停止 |

## サウンドについて

このリポジトリには、多くの効果音と音楽の一部のレイヤーが含まれていません。素材に使った録音を、ファイルとして再配布できないためです。序盤のウェーブとボス戦は、完成版よりかなり静かです。すべての音が入った完成版は[こちらですぐに遊べます](https://wooju.dev/ja/gallery/crestless/)。詳しくは[CREDITS.md](CREDITS.md)をご覧ください。

## コード

- 素のJavaScriptとCanvasで作られています。ライブラリはなく、開発時のビルドも不要です。
- `game/kit/` はこのゲームに依存しない共通モジュールです。フォルダーをコピーすれば、ほかのゲームでも使えます。
- `game/data/` に速度、ダメージ、ウェーブ、時間などの数値があります。
- どこを変更すればよいかは[game/README.md](game/README.md)にあります。この文書とコードのコメントは韓国語です。

テストにはWindowsのMicrosoft Edgeが必要です。

```
node game/tools/test.mjs
```

## ライセンス

コードと収録されているサウンドは[MITライセンス](LICENSE)です。CRESTLESSという名前、ロゴ、キャラクター、ストーリーは含まれません。詳しくは[CREDITS.md](CREDITS.md)をご覧ください。

このゲームはAI（[Claude Code](https://claude.com/claude-code)）を使って作りました。完成済みで、今後の開発予定はありません。24時間で作りながら学んだことは[制作記](https://wooju.dev/ja/thoughts/crestless-in-24-hours/)で読めます。
