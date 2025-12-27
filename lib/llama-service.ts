/**
 * LLM/VLMサービス
 * llama.rnを使用したオンデバイスLLM推論
 */

import { Platform } from 'react-native';
import type {
  LlamaContext,
  LlamaInitOptions,
  CompletionParams,
  CompletionResult,
  CompletionChunk,
  ChatMessage,
  MultimodalSupport,
} from 'llama.rn';

// モデル情報
export interface LlamaModel {
  id: string;
  name: string;
  size: string;
  url: string;
  mmprojUrl?: string;
  description: string;
  capabilities: ('text' | 'vision' | 'audio')[];
  contextLength: number;
  quantization: string;
}

// 利用可能なLLMモデル
export const LLAMA_MODELS: LlamaModel[] = [
  {
    id: 'qwen2-vl-2b-q4',
    name: 'Qwen2-VL 2B (Q4_K_M)',
    size: '1.5 GB',
    url: 'https://huggingface.co/Qwen/Qwen2-VL-2B-Instruct-GGUF/resolve/main/qwen2-vl-2b-instruct-q4_k_m.gguf',
    mmprojUrl: 'https://huggingface.co/Qwen/Qwen2-VL-2B-Instruct-GGUF/resolve/main/mmproj-qwen2-vl-2b-instruct-f16.gguf',
    description: 'Qwen2-VL 2Bモデル。テキストと画像理解に対応。',
    capabilities: ['text', 'vision'],
    contextLength: 4096,
    quantization: 'Q4_K_M',
  },
  {
    id: 'qwen2.5-1.5b-q4',
    name: 'Qwen2.5 1.5B (Q4_K_M)',
    size: '1.0 GB',
    url: 'https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF/resolve/main/qwen2.5-1.5b-instruct-q4_k_m.gguf',
    description: 'Qwen2.5 1.5Bモデル。軽量で高速。',
    capabilities: ['text'],
    contextLength: 32768,
    quantization: 'Q4_K_M',
  },
  {
    id: 'llama3.2-1b-q4',
    name: 'Llama 3.2 1B (Q4_K_M)',
    size: '0.8 GB',
    url: 'https://huggingface.co/bartowski/Llama-3.2-1B-Instruct-GGUF/resolve/main/Llama-3.2-1B-Instruct-Q4_K_M.gguf',
    description: 'Llama 3.2 1Bモデル。最軽量で高速。',
    capabilities: ['text'],
    contextLength: 8192,
    quantization: 'Q4_K_M',
  },
  {
    id: 'llama3.2-3b-q4',
    name: 'Llama 3.2 3B (Q4_K_M)',
    size: '2.0 GB',
    url: 'https://huggingface.co/bartowski/Llama-3.2-3B-Instruct-GGUF/resolve/main/Llama-3.2-3B-Instruct-Q4_K_M.gguf',
    description: 'Llama 3.2 3Bモデル。バランスの取れた性能。',
    capabilities: ['text'],
    contextLength: 8192,
    quantization: 'Q4_K_M',
  },
  {
    id: 'smollm2-1.7b-q4',
    name: 'SmolLM2 1.7B (Q4_K_M)',
    size: '1.1 GB',
    url: 'https://huggingface.co/HuggingFaceTB/SmolLM2-1.7B-Instruct-GGUF/resolve/main/smollm2-1.7b-instruct-q4_k_m.gguf',
    description: 'SmolLM2 1.7Bモデル。コンパクトで効率的。',
    capabilities: ['text'],
    contextLength: 8192,
    quantization: 'Q4_K_M',
  },
];

// LlamaServiceクラス
class LlamaService {
  private context: LlamaContext | null = null;
  private isInitialized = false;
  private currentModelId: string | null = null;
  private multimodalEnabled = false;

  /**
   * Llamaコンテキストを初期化
   */
  async initialize(
    modelPath: string,
    modelId: string,
    options?: Partial<LlamaInitOptions>
  ): Promise<boolean> {
    try {
      // 既存のコンテキストを解放
      if (this.context) {
        await this.release();
      }

      // llama.rnをダイナミックインポート
      const llamaModule = await import('llama.rn');
      const { initLlama } = llamaModule;

      const initOptions: LlamaInitOptions = {
        model: modelPath,
        use_mlock: true,
        n_ctx: options?.n_ctx || 2048,
        n_gpu_layers: Platform.OS === 'ios' ? 99 : (options?.n_gpu_layers || 0),
        ctx_shift: false, // マルチモーダル用に無効化
        ...options,
      };

      const result = await initLlama(initOptions);
      this.context = result;
      this.isInitialized = true;
      this.currentModelId = modelId;

      console.log('[LlamaService] Initialized with model:', modelId);
      console.log('[LlamaService] GPU enabled:', result.gpu);
      if (!result.gpu && result.reasonNoGPU) {
        console.log('[LlamaService] Reason no GPU:', result.reasonNoGPU);
      }

      return true;
    } catch (error) {
      console.error('[LlamaService] Initialization failed:', error);
      this.isInitialized = false;
      return false;
    }
  }

  /**
   * マルチモーダルサポートを初期化
   */
  async initializeMultimodal(mmprojPath: string): Promise<boolean> {
    if (!this.context || !this.isInitialized) {
      throw new Error('Llama context not initialized');
    }

    try {
      const success = await this.context.initMultimodal({
        path: mmprojPath,
        use_gpu: Platform.OS === 'ios',
      });

      if (success) {
        this.multimodalEnabled = true;
        const support = await this.context.getMultimodalSupport();
        console.log('[LlamaService] Multimodal initialized:', support);
      }

      return success;
    } catch (error) {
      console.error('[LlamaService] Multimodal initialization failed:', error);
      return false;
    }
  }

  /**
   * チャット補完を実行
   */
  async chat(
    messages: ChatMessage[],
    options?: Partial<CompletionParams>,
    onToken?: (token: string) => void
  ): Promise<CompletionResult> {
    if (!this.context || !this.isInitialized) {
      throw new Error('Llama context not initialized');
    }

    const stopWords = [
      '</s>',
      '<|end|>',
      '<|eot_id|>',
      '<|end_of_text|>',
      '<|im_end|>',
      '<|EOT|>',
      '<|END_OF_TURN_TOKEN|>',
      '<|end_of_turn|>',
      '<|endoftext|>',
    ];

    const params: CompletionParams = {
      messages,
      n_predict: options?.n_predict || 512,
      temperature: options?.temperature || 0.7,
      top_p: options?.top_p || 0.9,
      stop: [...stopWords, ...(options?.stop || [])],
      ...options,
    };

    const callback = onToken
      ? (data: CompletionChunk) => onToken(data.token)
      : undefined;

    return await this.context.completion(params, callback);
  }

  /**
   * テキスト補完を実行
   */
  async complete(
    prompt: string,
    options?: Partial<CompletionParams>,
    onToken?: (token: string) => void
  ): Promise<CompletionResult> {
    if (!this.context || !this.isInitialized) {
      throw new Error('Llama context not initialized');
    }

    const params: CompletionParams = {
      prompt,
      n_predict: options?.n_predict || 512,
      temperature: options?.temperature || 0.7,
      top_p: options?.top_p || 0.9,
      ...options,
    };

    const callback = onToken
      ? (data: CompletionChunk) => onToken(data.token)
      : undefined;

    return await this.context.completion(params, callback);
  }

  /**
   * 要約を生成
   */
  async summarize(
    text: string,
    options?: { maxLength?: number; language?: string },
    onToken?: (token: string) => void
  ): Promise<string> {
    const language = options?.language || 'ja';
    const systemPrompt =
      language === 'ja'
        ? 'あなたは優秀な要約アシスタントです。与えられたテキストを簡潔に要約してください。'
        : 'You are an excellent summarization assistant. Please summarize the given text concisely.';

    const userPrompt =
      language === 'ja'
        ? `以下のテキストを要約してください:\n\n${text}`
        : `Please summarize the following text:\n\n${text}`;

    const result = await this.chat(
      [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      { n_predict: options?.maxLength || 256 },
      onToken
    );

    return result.text;
  }

  /**
   * 画像を分析
   */
  async analyzeImage(
    imagePath: string,
    prompt?: string,
    onToken?: (token: string) => void
  ): Promise<string> {
    if (!this.multimodalEnabled) {
      throw new Error('Multimodal not initialized');
    }

    const userPrompt = prompt || 'この画像を詳しく説明してください。';

    const result = await this.chat(
      [
        {
          role: 'user',
          content: [
            { type: 'text', text: userPrompt },
            { type: 'image_url', image_url: { url: imagePath } },
          ],
        },
      ],
      { n_predict: 512 },
      onToken
    );

    return result.text;
  }

  /**
   * 埋め込みベクトルを取得
   */
  async getEmbedding(text: string): Promise<number[]> {
    if (!this.context || !this.isInitialized) {
      throw new Error('Llama context not initialized');
    }

    return await this.context.embedding(text);
  }

  /**
   * ドキュメントをリランク
   */
  async rerank(
    query: string,
    documents: string[],
    topN?: number
  ): Promise<{ index: number; score: number }[]> {
    if (!this.context || !this.isInitialized) {
      throw new Error('Llama context not initialized');
    }

    return await this.context.rerank(query, documents, { top_n: topN });
  }

  /**
   * コンテキストを解放
   */
  async release(): Promise<void> {
    if (this.context) {
      if (this.multimodalEnabled) {
        await this.context.releaseMultimodal();
        this.multimodalEnabled = false;
      }
      await this.context.release();
      this.context = null;
      this.isInitialized = false;
      this.currentModelId = null;
      console.log('[LlamaService] Context released');
    }
  }

  /**
   * ステータスを取得
   */
  getStatus(): {
    isInitialized: boolean;
    modelId: string | null;
    multimodalEnabled: boolean;
  } {
    return {
      isInitialized: this.isInitialized,
      modelId: this.currentModelId,
      multimodalEnabled: this.multimodalEnabled,
    };
  }

  /**
   * マルチモーダルサポートを取得
   */
  async getMultimodalSupport(): Promise<MultimodalSupport | null> {
    if (!this.context || !this.isInitialized) {
      return null;
    }

    try {
      return await this.context.getMultimodalSupport();
    } catch {
      return null;
    }
  }
}

// シングルトンインスタンス
export const llamaService = new LlamaService();

// モデルダウンロード用のユーティリティ
export async function downloadLlamaModel(
  model: LlamaModel,
  onProgress?: (progress: number, type: 'model' | 'mmproj') => void
): Promise<{ modelPath: string; mmprojPath?: string }> {
  const RNFS = await import('react-native-fs');

  const modelDir = `${RNFS.DocumentDirectoryPath}/llama-models`;
  const modelPath = `${modelDir}/${model.id}.gguf`;

  // ディレクトリが存在しない場合は作成
  const dirExists = await RNFS.exists(modelDir);
  if (!dirExists) {
    await RNFS.mkdir(modelDir);
  }

  // モデルが既にダウンロード済みか確認
  const modelExists = await RNFS.exists(modelPath);
  if (!modelExists) {
    console.log('[LlamaService] Downloading model:', model.id);

    const downloadResult = RNFS.downloadFile({
      fromUrl: model.url,
      toFile: modelPath,
      progress: (res) => {
        const progress = res.bytesWritten / res.contentLength;
        onProgress?.(progress, 'model');
      },
    });

    const result = await downloadResult.promise;
    if (result.statusCode !== 200) {
      throw new Error(`Failed to download model: ${result.statusCode}`);
    }

    console.log('[LlamaService] Model downloaded:', model.id);
  }

  // mmprojファイルのダウンロード（存在する場合）
  let mmprojPath: string | undefined;
  if (model.mmprojUrl) {
    mmprojPath = `${modelDir}/${model.id}-mmproj.gguf`;
    const mmprojExists = await RNFS.exists(mmprojPath);

    if (!mmprojExists) {
      console.log('[LlamaService] Downloading mmproj:', model.id);

      const downloadResult = RNFS.downloadFile({
        fromUrl: model.mmprojUrl,
        toFile: mmprojPath,
        progress: (res) => {
          const progress = res.bytesWritten / res.contentLength;
          onProgress?.(progress, 'mmproj');
        },
      });

      const result = await downloadResult.promise;
      if (result.statusCode !== 200) {
        throw new Error(`Failed to download mmproj: ${result.statusCode}`);
      }

      console.log('[LlamaService] mmproj downloaded:', model.id);
    }
  }

  return { modelPath, mmprojPath };
}

// モデルが存在するか確認
export async function checkLlamaModelExists(
  modelId: string
): Promise<{ model: boolean; mmproj: boolean }> {
  try {
    const RNFS = await import('react-native-fs');
    const modelPath = `${RNFS.DocumentDirectoryPath}/llama-models/${modelId}.gguf`;
    const mmprojPath = `${RNFS.DocumentDirectoryPath}/llama-models/${modelId}-mmproj.gguf`;

    return {
      model: await RNFS.exists(modelPath),
      mmproj: await RNFS.exists(mmprojPath),
    };
  } catch {
    return { model: false, mmproj: false };
  }
}

// モデルパスを取得
export async function getLlamaModelPath(
  modelId: string
): Promise<{ modelPath: string | null; mmprojPath: string | null }> {
  try {
    const RNFS = await import('react-native-fs');
    const modelPath = `${RNFS.DocumentDirectoryPath}/llama-models/${modelId}.gguf`;
    const mmprojPath = `${RNFS.DocumentDirectoryPath}/llama-models/${modelId}-mmproj.gguf`;

    return {
      modelPath: (await RNFS.exists(modelPath)) ? modelPath : null,
      mmprojPath: (await RNFS.exists(mmprojPath)) ? mmprojPath : null,
    };
  } catch {
    return { modelPath: null, mmprojPath: null };
  }
}

// モデルを削除
export async function deleteLlamaModel(modelId: string): Promise<boolean> {
  try {
    const RNFS = await import('react-native-fs');
    const modelPath = `${RNFS.DocumentDirectoryPath}/llama-models/${modelId}.gguf`;
    const mmprojPath = `${RNFS.DocumentDirectoryPath}/llama-models/${modelId}-mmproj.gguf`;

    if (await RNFS.exists(modelPath)) {
      await RNFS.unlink(modelPath);
    }
    if (await RNFS.exists(mmprojPath)) {
      await RNFS.unlink(mmprojPath);
    }

    console.log('[LlamaService] Model deleted:', modelId);
    return true;
  } catch (error) {
    console.error('[LlamaService] Failed to delete model:', error);
    return false;
  }
}
