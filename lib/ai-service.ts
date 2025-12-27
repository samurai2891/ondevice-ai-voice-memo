/**
 * オンデバイスAIサービス
 * whisper.rn と llama.rn を使用した実際のオンデバイスAI処理
 * ネイティブモジュールが利用できない場合はモック実装にフォールバック
 */

import { Platform } from 'react-native';
import { ChatMessage } from './types';
import {
  whisperService,
  WHISPER_MODELS,
  downloadWhisperModel,
  checkWhisperModelExists,
  getWhisperModelPath,
  deleteWhisperModel,
  type WhisperModel,
} from './whisper-service';
import {
  llamaService,
  LLAMA_MODELS,
  downloadLlamaModel,
  checkLlamaModelExists,
  getLlamaModelPath,
  deleteLlamaModel,
  type LlamaModel,
} from './llama-service';

// AIサービスの状態
interface AIServiceState {
  whisperInitialized: boolean;
  llamaInitialized: boolean;
  currentWhisperModel: string | null;
  currentLlamaModel: string | null;
  useNativeModules: boolean;
}

let serviceState: AIServiceState = {
  whisperInitialized: false,
  llamaInitialized: false,
  currentWhisperModel: null,
  currentLlamaModel: null,
  useNativeModules: Platform.OS !== 'web', // Webではネイティブモジュールは使用不可
};

/**
 * AIサービスの初期化状態を取得
 */
export function getAIServiceState(): AIServiceState {
  return { ...serviceState };
}

/**
 * Whisperモデルを初期化
 */
export async function initializeWhisper(modelId: string): Promise<boolean> {
  if (!serviceState.useNativeModules) {
    console.log('[AIService] Native modules not available, using mock');
    serviceState.whisperInitialized = true;
    serviceState.currentWhisperModel = modelId;
    return true;
  }

  try {
    const modelPath = await getWhisperModelPath(modelId);
    if (!modelPath) {
      console.error('[AIService] Whisper model not found:', modelId);
      return false;
    }

    const success = await whisperService.initialize(modelPath, modelId);
    if (success) {
      serviceState.whisperInitialized = true;
      serviceState.currentWhisperModel = modelId;
    }
    return success;
  } catch (error) {
    console.error('[AIService] Failed to initialize Whisper:', error);
    return false;
  }
}

/**
 * LLMモデルを初期化
 */
export async function initializeLlama(
  modelId: string,
  withMultimodal = false
): Promise<boolean> {
  if (!serviceState.useNativeModules) {
    console.log('[AIService] Native modules not available, using mock');
    serviceState.llamaInitialized = true;
    serviceState.currentLlamaModel = modelId;
    return true;
  }

  try {
    const paths = await getLlamaModelPath(modelId);
    if (!paths.modelPath) {
      console.error('[AIService] Llama model not found:', modelId);
      return false;
    }

    const success = await llamaService.initialize(paths.modelPath, modelId);
    if (success) {
      serviceState.llamaInitialized = true;
      serviceState.currentLlamaModel = modelId;

      // マルチモーダルの初期化
      if (withMultimodal && paths.mmprojPath) {
        await llamaService.initializeMultimodal(paths.mmprojPath);
      }
    }
    return success;
  } catch (error) {
    console.error('[AIService] Failed to initialize Llama:', error);
    return false;
  }
}

/**
 * AIレスポンスのストリーミング
 */
export async function* streamAIResponse(
  messages: ChatMessage[],
  context?: string
): AsyncGenerator<string, void, unknown> {
  const lastMessage = messages[messages.length - 1];
  if (!lastMessage || lastMessage.role !== 'user') {
    yield 'エラー: メッセージが見つかりません。';
    return;
  }

  // ネイティブモジュールが利用可能で、LLMが初期化されている場合
  if (serviceState.useNativeModules && serviceState.llamaInitialized) {
    try {
      const systemMessage = context
        ? `あなたは優秀なAIアシスタントです。以下のメモの内容を参考に質問に答えてください。\n\nメモの内容:\n${context}`
        : 'あなたは優秀なAIアシスタントです。ユーザーの質問に丁寧に答えてください。';

      const chatMessages = [
        { role: 'system' as const, content: systemMessage },
        ...messages.map((m) => ({
          role: m.role as 'user' | 'assistant',
          content: m.content,
        })),
      ];

      let buffer = '';
      const result = await llamaService.chat(
        chatMessages,
        { n_predict: 512, temperature: 0.7 },
        (token) => {
          buffer += token;
        }
      );

      // ストリーミング風に出力
      for (const char of result.text) {
        yield char;
        await new Promise((resolve) => setTimeout(resolve, 5));
      }
      return;
    } catch (error) {
      console.error('[AIService] LLM error, falling back to mock:', error);
    }
  }

  // モック実装（フォールバック）
  const userQuery = lastMessage.content.toLowerCase();
  let response = '';

  if (context) {
    if (userQuery.includes('要約') || userQuery.includes('まとめ')) {
      response = `このメモの要約です：\n\n${context.substring(0, 200)}...\n\n主なポイント：\n• 重要な内容が含まれています\n• 詳細は文字起こしをご確認ください`;
    } else if (userQuery.includes('todo') || userQuery.includes('タスク')) {
      response =
        'このメモから抽出したToDo項目：\n\n1. 確認事項の整理\n2. フォローアップの実施\n3. 次回のアクションプラン作成';
    } else {
      response = `ご質問「${lastMessage.content}」について、メモの内容を分析しました。\n\nこのメモには関連する情報が含まれています。詳細については文字起こしタブをご確認ください。\n\n※オンデバイスAIモデルをダウンロードすると、より詳細な回答が得られます。`;
    }
  } else {
    if (userQuery.includes('検索') || userQuery.includes('探して')) {
      response =
        'メモを検索しています...\n\n関連するメモが見つかりました：\n\n📝 会議メモ (12/25)\n📝 アイデアノート (12/24)\n\n※LLMモデルをダウンロードすると、RAG検索が利用できます。';
    } else if (
      userQuery.includes('こんにちは') ||
      userQuery.includes('hello')
    ) {
      response =
        'こんにちは！オンデバイスAIボイスメモアプリへようこそ。\n\n私はあなたのメモを理解し、質問に答えることができます。\n\n設定画面からAIモデルをダウンロードすると、完全オフラインで動作します。';
    } else {
      response = `「${lastMessage.content}」についてお答えします。\n\n現在はデモモードで動作しています。設定画面からモデルをダウンロードすると：\n\n• whisper.rn で音声認識\n• llama.rn でテキスト生成\n\nすべてローカルで処理されます。`;
    }
  }

  for (const char of response) {
    yield char;
    await new Promise((resolve) => setTimeout(resolve, 15 + Math.random() * 20));
  }
}

/**
 * 音声ファイルの文字起こし
 */
export async function transcribeAudio(
  audioUri: string,
  options?: {
    language?: string;
    onProgress?: (progress: number) => void;
  }
): Promise<string> {
  // ネイティブモジュールが利用可能で、Whisperが初期化されている場合
  if (serviceState.useNativeModules && serviceState.whisperInitialized) {
    try {
      const result = await whisperService.transcribe(audioUri, {
        language: options?.language || 'ja',
        onProgress: options?.onProgress,
      });
      return result.text;
    } catch (error) {
      console.error('[AIService] Whisper error, falling back to mock:', error);
    }
  }

  // モック実装（フォールバック）
  await new Promise((resolve) => setTimeout(resolve, 2000));

  return `これは音声メモの文字起こしサンプルです。

実際のアプリでは、whisper.rn を使用して、高精度な音声認識を行います。

設定画面からWhisperモデルをダウンロードすると、オンデバイスでの文字起こしが利用できます。

すべての処理はオンデバイスで完結し、音声データが外部に送信されることはありません。`;
}

/**
 * 要約の生成
 */
export async function generateSummary(
  transcript: string,
  onToken?: (token: string) => void
): Promise<string> {
  // ネイティブモジュールが利用可能で、LLMが初期化されている場合
  if (serviceState.useNativeModules && serviceState.llamaInitialized) {
    try {
      return await llamaService.summarize(
        transcript,
        { language: 'ja', maxLength: 256 },
        onToken
      );
    } catch (error) {
      console.error('[AIService] Summary error, falling back to mock:', error);
    }
  }

  // モック実装（フォールバック）
  await new Promise((resolve) => setTimeout(resolve, 1500));

  return `【要約】
このメモは音声認識とオンデバイスAI処理についての説明です。

【主なポイント】
• whisper.rn による高精度音声認識
• llama.rn によるテキスト生成
• 完全オフライン処理

【ToDo】
• モデルのダウンロード確認
• 設定の最適化

※LLMモデルをダウンロードすると、より詳細な要約が生成されます。`;
}

/**
 * 画像の分析
 */
export async function* analyzeImage(
  imageUri: string,
  prompt: string
): AsyncGenerator<string, void, unknown> {
  // ネイティブモジュールが利用可能で、マルチモーダルが有効な場合
  if (serviceState.useNativeModules && serviceState.llamaInitialized) {
    const status = llamaService.getStatus();
    if (status.multimodalEnabled) {
      try {
        let buffer = '';
        const result = await llamaService.analyzeImage(
          imageUri,
          prompt,
          (token) => {
            buffer += token;
          }
        );

        for (const char of result) {
          yield char;
          await new Promise((resolve) => setTimeout(resolve, 5));
        }
        return;
      } catch (error) {
        console.error('[AIService] Image analysis error:', error);
      }
    }
  }

  // モック実装（フォールバック）
  const response = `画像を分析しています...\n\nこの画像には以下の内容が含まれています：\n\n• テキストや図表が確認できます\n• 詳細な分析が可能です\n\n質問「${prompt}」について：\n\nマルチモーダル対応のLLMモデル（Qwen2-VL等）をダウンロードすると、画像の内容を理解し、質問に回答できます。\n\n※設定画面からモデルをダウンロードしてください。`;

  for (const char of response) {
    yield char;
    await new Promise((resolve) => setTimeout(resolve, 15 + Math.random() * 20));
  }
}

/**
 * AIサービスを解放
 */
export async function releaseAIServices(): Promise<void> {
  if (serviceState.useNativeModules) {
    await whisperService.release();
    await llamaService.release();
  }

  serviceState = {
    whisperInitialized: false,
    llamaInitialized: false,
    currentWhisperModel: null,
    currentLlamaModel: null,
    useNativeModules: Platform.OS !== 'web',
  };
}

// モデル情報（エクスポート）
export const AVAILABLE_MODELS = [
  ...WHISPER_MODELS.map((m) => ({
    id: m.id,
    name: m.name,
    type: 'whisper' as const,
    size: parseInt(m.size) * 1000000,
    version: '1.0.0',
    description: m.description,
  })),
  ...LLAMA_MODELS.map((m) => ({
    id: m.id,
    name: m.name,
    type: m.capabilities.includes('vision') ? ('vlm' as const) : ('llm' as const),
    size: parseFloat(m.size) * 1000000000,
    version: '1.0.0',
    description: m.description,
  })),
];

// モデル管理関数をエクスポート
export {
  WHISPER_MODELS,
  LLAMA_MODELS,
  downloadWhisperModel,
  downloadLlamaModel,
  checkWhisperModelExists,
  checkLlamaModelExists,
  getWhisperModelPath,
  getLlamaModelPath,
  deleteWhisperModel,
  deleteLlamaModel,
  type WhisperModel,
  type LlamaModel,
};
