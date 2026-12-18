# PAST SELF / 過去の自分

Phaser 3.90.0 を利用した、PC・スマホ対応の1人用ブラウザゲーム。

## 遊び方
WASD / 矢印キー、スマホではゲーム画面をドラッグして移動。黄色い結晶を拾ってエネルギーを回復し、スコアを増やす。10秒ごとに直前の10秒間の移動を繰り返す分身が増える。分身に触れるかエネルギーがなくなると終了。分身の生成直後・ループ切り替え直後は短い猶予がある。

## 公開
index.html、style.css、game.js、phaser.min.js、LICENSE-Phaser.md をリポジトリのルートに置き、Settings → Pages → Deploy from a branch → main / (root) を設定する。以降の main 更新を自動公開する。
ローカルでは index.html を開くか、フォルダ内で python -m http.server を実行する。
Phaser は MIT ライセンス。ライセンスは LICENSE-Phaser.md に同梱。

## 構成
- index.html: UI
- style.css: レスポンシブレイアウト
- game.js: 描画、移動、記録、再生、得点
- phaser.min.js: Phaser 本体（ネット接続不要）

## Google Analytics 4
- analytics.js: GA4タグ（G-EMTFJBS855）と同意設定を管理。本番URLのみに送信し、許可された場合のみタグを読み込む。広告関連の同意は拒否状態。拒否してもゲームは利用可能。
- game_start: ゲーム開始（リトライを含む）
- retry: リトライボタン
- game_over: 終了（survival_seconds、final_score、echo_count、gems_collected、end_reason）
- game_name: pastself
- GA4のレポートで独自パラメータを分析するには、管理 → カスタム定義に数値はカスタム指標、end_reason はイベントスコープのカスタムディメンションを登録する。
