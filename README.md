# AIボイスメモ - オンデバイスAIボイスメモアプリ

完全オフラインで動作するAI搭載ボイスメモアプリです。音声録音、文字起こし、要約、AIチャット機能を備えています。

## 特徴

- **完全オフライン動作**: すべてのAI処理がデバイス上で完結
- **音声録音・再生**: 高品質な音声録音と再生機能
- **リアルタイム文字起こし**: WhisperKitによる高精度な音声認識
- **AI要約**: LLMによる自動要約生成
- **AIチャット**: メモ内容についてAIと対話
- **RAG検索**: 全メモを横断した検索と質問応答
- **画像理解**: VLMによる画像内容の分析
- **プライバシー保護**: データが外部に送信されることはありません

## 技術スタック

- **フレームワーク**: React Native + Expo SDK 54
- **言語**: TypeScript
- **スタイリング**: NativeWind (Tailwind CSS)
- **状態管理**: React Context + AsyncStorage
- **AI/ML** (将来実装予定):
  - WhisperKit (音声認識)
  - Qwen3-VL 4B (LLM/VLM)
  - Ruri-Embedding (RAG用埋め込み)

## 画面構成

| 画面 | 説明 |
|------|------|
| ホーム | メモ一覧、検索、新規録音ボタン |
| 録音 | 音声録音、リアルタイム文字起こし表示 |
| メモ詳細 | 文字起こし、要約、AIチャット |
| チャット | RAG検索チャット、画像理解チャット |
| 設定 | AI設定、モデル管理、録音設定 |

## セットアップ

### 必要条件

- Node.js 18以上
- pnpm 9以上
- Expo Go アプリ (iOS/Android)

### インストール

```bash
# 依存関係のインストール
pnpm install

# 開発サーバーの起動
pnpm dev
```

### 実機でのテスト

1. Expo Go アプリをインストール
2. 開発サーバー起動後に表示されるQRコードをスキャン
3. アプリがExpo Go内で起動

## プロジェクト構成

```
app/
  (tabs)/
    index.tsx      # ホーム画面（メモ一覧）
    chat.tsx       # チャット画面
    settings.tsx   # 設定画面
  recording.tsx    # 録音画面
  memo/[id].tsx    # メモ詳細画面

components/
  chat/            # チャットUIコンポーネント
  memo/            # メモカードコンポーネント
  recording/       # 録音関連コンポーネント
  audio/           # 音声再生コンポーネント

lib/
  types.ts         # 型定義
  memo-store.tsx   # 状態管理
  ai-service.ts    # AIサービス（モック）
```

## オンデバイスAI実装について

現在のバージョンではAI機能はモック実装となっています。実際のオンデバイスAI機能を実装するには、以下のライブラリを統合する必要があります：

### 音声認識 (WhisperKit)
- Apple純正のSpeech APIまたはWhisperKitを使用
- iOS: `react-native-whisper` または Swift Package Manager経由

### LLM/VLM (Qwen3-VL)
- MLX/CoreML形式に変換したモデルを使用
- `react-native-executorch` または `react-native-mlkit` を検討

### 埋め込みモデル (Ruri-Embedding)
- RAG検索用のベクトル埋め込み
- ローカルベクトルDBとの連携

## ライセンス

MIT License

## 貢献

プルリクエストを歓迎します。大きな変更を行う場合は、まずissueを作成して議論してください。
