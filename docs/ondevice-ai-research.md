# オンデバイスAI統合調査結果

## 音声認識: whisper.rn

**リポジトリ:** https://github.com/mybigday/whisper.rn
**バージョン:** 0.5.4
**スター数:** 704

### 概要
- whisper.cppのReact Nativeバインディング
- OpenAIのWhisper ASRモデルをオンデバイスで実行
- iOS (Core ML対応)、Android両対応

### 主な機能
- 音声ファイルからの文字起こし
- リアルタイム文字起こし（RealtimeTranscriber）
- Voice Activity Detection (VAD)
- Core ML対応（iOS 15.0+）

### インストール
```bash
npm install whisper.rn
```

### 使用例
```typescript
import { initWhisper } from 'whisper.rn'

const whisperContext = await initWhisper({
  filePath: 'file://.../ggml-tiny.en.bin',
})

const { stop, promise } = whisperContext.transcribe(sampleFilePath, { language: 'ja' })
const { result } = await promise
```

### モデル
- Hugging Face: https://huggingface.co/ggerganov/whisper.cpp/tree/main
- 推奨: ggml-small.bin (日本語対応)

---

## LLM/VLM: llama.rn

**リポジトリ:** https://github.com/mybigday/llama.rn
**バージョン:** 0.10.0-rc.3
**スター数:** 748

### 概要
- llama.cppのReact Nativeバインディング
- GGUFフォーマットのLLMをオンデバイスで実行
- マルチモーダル対応（Vision/Audio）

### 主な機能
- GPU/NPUアクセラレーション（Metal/OpenCL/Hexagon）
- マルチモーダルサポート（画像・音声理解）
- 並列デコード
- ツール呼び出し
- 文法サンプリング（GBNF/JSON Schema）

### インストール
```bash
npm install llama.rn
```

### 使用例
```typescript
import { initLlama } from 'llama.rn'

const context = await initLlama({
  model: modelPath,
  use_mlock: true,
  n_ctx: 2048,
  n_gpu_layers: 99,
})

const result = await context.completion({
  messages: [
    { role: 'system', content: 'You are a helpful assistant.' },
    { role: 'user', content: 'Hello!' },
  ],
  n_predict: 100,
})
```

### マルチモーダル使用例
```typescript
// mmprojファイルで初期化
await context.initMultimodal({
  path: 'path/to/mmproj-model.gguf',
  use_gpu: true,
})

// 画像理解
const result = await context.completion({
  messages: [{
    role: 'user',
    content: [
      { type: 'text', text: 'この画像を説明してください' },
      { type: 'image_url', image_url: { url: 'file:///path/to/image.jpg' } },
    ],
  }],
})
```

---

## Qwen2-VLモデルについて

### GGUFモデル
- Hugging Face: https://huggingface.co/Qwen/Qwen2-VL-2B-Instruct-GGUF
- 推奨: Qwen2-VL-2B-Instruct-Q4_K_M.gguf (約1.5GB)

### 注意点
- llama.rnでQwen2-VLを使用するには、対応するmmprojファイルが必要
- モバイルデバイスでは2Bモデルが推奨（メモリ制約）

---

## 実装計画

1. **whisper.rn統合**
   - パッケージインストール
   - モデルダウンロード機能
   - 文字起こしサービスの実装

2. **llama.rn統合**
   - パッケージインストール
   - Qwen2-VLモデルのダウンロード機能
   - チャット・要約・画像理解サービスの実装

3. **Expo対応**
   - prebuildが必要
   - app.config.tsにプラグイン設定追加
