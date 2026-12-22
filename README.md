# 人生ゲーム ～人生は冒険～　第9版

**[ブラウザで遊ぶ](https://rikuhira115-sudo.github.io/jinnseigame/)**　／　[遊び方・カードの価格](guide.md)　／　[旧作「LIFE ～人生の選択～」で遊ぶ](https://rikuhira115-sudo.github.io/jinnseigame/classic.html)

ミニチュアの島を巡り、最後の灯台で所持金・住宅・お宝・表彰を合計して総資産を競います。1台のPCで1〜6人。CPUとの対戦や、全員CPUでの観戦もできます。

## 遊び始めるには

1. **[ゲームを開く](https://rikuhira115-sudo.github.io/jinnseigame/)**。WebGLが使えるPCのブラウザで開いてください。
2. 「はじめから」で人数を決め、名前・見た目・人とCPUの割り当てを選びます。
3. 0歳からのフル、18歳からのショートとクイックから、所要時間に合わせてコースを選びます。
4. クリック、または矢印キーとEnterで操作します。決定はスペース、戻る操作はEscでもできます。Joy-Conは「設定・コントローラー」で接続を確認してボタンを登録できます。

途中の記録は同じ端末・ブラウザに保存します。PC版・公開版・旧作は別々の記録です。以前の「LIFE ～人生の選択～」の続きを開くときは[旧作のページ](https://rikuhira115-sudo.github.io/jinnseigame/classic.html)をご利用ください。

## 第9版の見どころ

- 学生時代は本線で能力を伸ばすか、交流通り・恋愛通りで人と知り合ったりデートしたりするか選べます。
- ラッキーマスにはまとまった賞金や、就業中に賞金と特別昇格試験のどちらかを選べるイベントがあります。
- お宝の価値は決算のお楽しみ。カードショップは一部の給料日だけ開きます。

## ファイルと動作確認

公開ページは `index.html` と `adventure9/` を使用します。旧作は `classic.html` と直下のスクリプトを使います。公開にビルド作業は不要です。

- `node build.cjs` でオフライン用の `LIFE.html` を作成します。旧作は `node build.cjs --classic` で作成します。
- `node adventure9/test-balance.cjs` で分岐・特別昇格試験を、`node adventure9/test-market.cjs` でショップを検証します。
- `node adventure9/test-studio.cjs` と `node adventure9/test-tour.cjs` でマスの内容や対戦の進行を確認できます。

## クレジット

- 背景は[みんちりえ（みんちり）](https://min-chi.material.jp/)と[ゲームまてりあるず（くらげさん）](https://game-materials.com/)の作品をゲーム内に使用しています。背景を素材として再配布しないでください。
- 図柄は Delapouite、Skoll、Lorc、Zajkonur による [Game-icons.net](https://game-icons.net/) の作品です。[CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) に基づき、表示色・サイズを変更して台紙と組み合わせています。個別の出典はゲーム内の「クレジット」で確認できます。
- 3D表示には Three.js を使用しています。MIT ライセンス表記は配布ファイルの冒頭に収録しています。
