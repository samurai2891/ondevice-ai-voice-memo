# AIボイスメモ - オンデバイスAIボイスメモアプリ

完全オフラインで動作するAI搭載ボイスメモアプリです。音声録音、文字起こし、要約、AIチャット機能を備えています。

## 特徴

- **完全オフライン動作**: すべてのAI処理がデバイス上で完結
- **音声録音・再生**: 高品質な音声録音と再生機能
- **リアルタイム文字起こし**: whisper.rnによる高精度な音声認識
- **AI要約**: llama.rnによる自動要約生成
- **AIチャット**: メモ内容についてAIと対話
- **RAG検索**: 全メモを横断した検索と質問応答
- **画像理解**: Qwen2-VLによる画像内容の分析
- **プライバシー保護**: データが外部に送信されることはありません

## 技術スタック

- **フレームワーク**: React Native + Expo SDK 54
- **言語**: TypeScript
- **スタイリング**: NativeWind (Tailwind CSS)
- **状態管理**: React Context + AsyncStorage
- **AI/ML**:
  - [whisper.rn](https://github.com/mybigday/whisper.rn) - 音声認識
  - [llama.rn](https://github.com/mybigday/llama.rn) - LLM/VLM推論

## 対応モデル

### 音声認識モデル (Whisper)

| モデル | サイズ | 説明 |
|--------|--------|------|
| Whisper Tiny | 75 MB | 最小モデル、高速 |
| Whisper Base | 142 MB | 基本モデル、バランス |
| Whisper Small | 466 MB | 日本語対応、高精度 |
| Whisper Medium | 1.5 GB | 高精度モデル |

### LLM/VLMモデル

| モデル | サイズ | 機能 |
|--------|--------|------|
| Qwen2-VL 2B | 1.5 GB | テキスト + 画像理解 |
| Qwen2.5 1.5B | 1.0 GB | テキスト生成 |
| Llama 3.2 1B | 0.8 GB | 軽量テキスト生成 |
| Llama 3.2 3B | 2.0 GB | バランス型 |
| SmolLM2 1.7B | 1.1 GB | コンパクト |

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

**注意**: whisper.rnとllama.rnはネイティブモジュールのため、Expo Goでは動作しません。実際のAI機能を使用するには、EASビルドまたは開発ビルドが必要です。

### ネイティブビルド（AI機能を使用する場合）

```bash
# 開発ビルドの作成
npx expo prebuild

# iOSビルド
cd ios && pod install && cd ..
npx expo run:ios

# Androidビルド
npx expo run:android
```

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
  ai-service.ts    # AIサービス統合
  whisper-service.ts  # whisper.rn統合
  llama-service.ts    # llama.rn統合

types/
  whisper.rn.d.ts  # whisper.rn型定義
  llama.rn.d.ts    # llama.rn型定義
```

## オンデバイスAI実装

### アーキテクチャ

```
┌─────────────────────────────────────────────────────────┐
│                    AIサービス層                          │
│  (ai-service.ts - 統合インターフェース)                   │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  ┌─────────────────┐     ┌─────────────────┐           │
│  │ WhisperService  │     │  LlamaService   │           │
│  │ (whisper.rn)    │     │  (llama.rn)     │           │
│  │                 │     │                 │           │
│  │ - 音声認識      │     │ - テキスト生成  │           │
│  │ - 文字起こし    │     │ - 要約         │           │
│  │                 │     │ - 画像理解     │           │
│  │                 │     │ - 埋め込み     │           │
│  └─────────────────┘     └─────────────────┘           │
│                                                         │
├─────────────────────────────────────────────────────────┤
│                    モデル管理                            │
│  - ダウンロード / 削除 / 初期化                          │
│  - 進捗表示 / ストレージ管理                             │
└─────────────────────────────────────────────────────────┘
```

### モデルのダウンロードと使用

1. 設定画面を開く
2. 使用したいモデルの「ダウンロード」をタップ
3. ダウンロード完了後、「有効化」をタップ
4. モデルが初期化され、AI機能が利用可能に

### フォールバック動作

ネイティブモジュールが利用できない環境（Web、Expo Go）では、自動的にモック実装にフォールバックします。

## テスト

```bash
# ユニットテストの実行
pnpm test
```

## ライセンス

MIT License

## 貢献

プルリクエストを歓迎します。大きな変更を行う場合は、まずissueを作成して議論してください。

## 参考リンク

- [whisper.rn](https://github.com/mybigday/whisper.rn) - React Native向けWhisper実装
- [llama.rn](https://github.com/mybigday/llama.rn) - React Native向けllama.cpp実装
- [Expo](https://expo.dev/) - React Nativeフレームワーク
