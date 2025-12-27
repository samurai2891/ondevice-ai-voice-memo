/**
 * WhisperKit音声認識サービス
 * whisper.rnを使用したオンデバイス音声認識
 */

import { Platform } from 'react-native';

// whisper.rnの型定義
interface WhisperContext {
  transcribe: (
    filePath: string | number,
    options?: TranscribeOptions
  ) => { stop: () => void; promise: Promise<TranscribeResult> };
  release: () => Promise<void>;
}

interface TranscribeOptions {
  language?: string;
  translate?: boolean;
  maxLen?: number;
  tokenTimestamps?: boolean;
  offset?: number;
  duration?: number;
  wordThold?: number;
  maxContext?: number;
  bestOf?: number;
  beamSize?: number;
  temperature?: number;
  temperatureInc?: number;
  prompt?: string;
  onProgress?: (progress: number) => void;
  onNewSegments?: (segments: TranscribeSegment[]) => void;
}

interface TranscribeSegment {
  text: string;
  t0: number;
  t1: number;
}

interface TranscribeResult {
  result: string;
  segments: TranscribeSegment[];
}

interface WhisperInitOptions {
  filePath: string | number;
  coreMLModelAsset?: {
    filename: string;
    assets: number[];
  };
  useGpu?: boolean;
  useCoreMLIos?: boolean;
}

// モデル情報
export interface WhisperModel {
  id: string;
  name: string;
  size: string;
  url: string;
  coreMLUrl?: string;
  description: string;
  languages: string[];
}

// 利用可能なWhisperモデル
export const WHISPER_MODELS: WhisperModel[] = [
  {
    id: 'tiny',
    name: 'Whisper Tiny',
    size: '75 MB',
    url: 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-tiny.bin',
    coreMLUrl: 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-tiny-encoder.mlmodelc.zip',
    description: '最小モデル。高速だが精度は低め。',
    languages: ['en'],
  },
  {
    id: 'tiny.en',
    name: 'Whisper Tiny (English)',
    size: '75 MB',
    url: 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-tiny.en.bin',
    coreMLUrl: 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-tiny.en-encoder.mlmodelc.zip',
    description: '英語専用の最小モデル。',
    languages: ['en'],
  },
  {
    id: 'base',
    name: 'Whisper Base',
    size: '142 MB',
    url: 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-base.bin',
    coreMLUrl: 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-base-encoder.mlmodelc.zip',
    description: '基本モデル。バランスの取れた性能。',
    languages: ['multilingual'],
  },
  {
    id: 'small',
    name: 'Whisper Small',
    size: '466 MB',
    url: 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-small.bin',
    coreMLUrl: 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-small-encoder.mlmodelc.zip',
    description: '日本語対応。高精度な文字起こし。',
    languages: ['multilingual', 'ja'],
  },
  {
    id: 'medium',
    name: 'Whisper Medium',
    size: '1.5 GB',
    url: 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-medium.bin',
    coreMLUrl: 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-medium-encoder.mlmodelc.zip',
    description: '高精度モデル。メモリ使用量が多い。',
    languages: ['multilingual', 'ja'],
  },
];

// WhisperServiceクラス
class WhisperService {
  private context: WhisperContext | null = null;
  private isInitialized = false;
  private currentModelId: string | null = null;

  /**
   * Whisperコンテキストを初期化
   */
  async initialize(modelPath: string, modelId: string): Promise<boolean> {
    try {
      // 既存のコンテキストを解放
      if (this.context) {
        await this.release();
      }

      // whisper.rnをダイナミックインポート（ネイティブモジュールのため）
      const whisperModule = await import('whisper.rn');
      const { initWhisper } = whisperModule;

      const options: WhisperInitOptions = {
        filePath: modelPath,
      };

      // iOSの場合、Core MLを有効化（利用可能な場合）
      if (Platform.OS === 'ios') {
        options.useCoreMLIos = true;
      }

      this.context = await initWhisper(options);
      this.isInitialized = true;
      this.currentModelId = modelId;

      console.log('[WhisperService] Initialized with model:', modelId);
      return true;
    } catch (error) {
      console.error('[WhisperService] Initialization failed:', error);
      this.isInitialized = false;
      return false;
    }
  }

  /**
   * 音声ファイルを文字起こし
   */
  async transcribe(
    audioPath: string,
    options?: {
      language?: string;
      onProgress?: (progress: number) => void;
      onNewSegments?: (segments: TranscribeSegment[]) => void;
    }
  ): Promise<{ text: string; segments: TranscribeSegment[] }> {
    if (!this.context || !this.isInitialized) {
      throw new Error('Whisper context not initialized');
    }

    const transcribeOptions: TranscribeOptions = {
      language: options?.language || 'ja',
      tokenTimestamps: true,
      onProgress: options?.onProgress,
      onNewSegments: options?.onNewSegments,
    };

    const { promise } = this.context.transcribe(audioPath, transcribeOptions);
    const result = await promise;

    return {
      text: result.result,
      segments: result.segments,
    };
  }

  /**
   * リアルタイム文字起こしを開始
   */
  startRealtimeTranscription(
    onSegment: (segment: TranscribeSegment) => void,
    options?: { language?: string }
  ): { stop: () => void } {
    // リアルタイム文字起こしの実装
    // RealtimeTranscriberを使用
    console.log('[WhisperService] Starting realtime transcription...');
    
    // プレースホルダー実装
    // 実際の実装ではRealtimeTranscriberを使用
    return {
      stop: () => {
        console.log('[WhisperService] Stopping realtime transcription');
      },
    };
  }

  /**
   * コンテキストを解放
   */
  async release(): Promise<void> {
    if (this.context) {
      await this.context.release();
      this.context = null;
      this.isInitialized = false;
      this.currentModelId = null;
      console.log('[WhisperService] Context released');
    }
  }

  /**
   * 初期化状態を確認
   */
  getStatus(): { isInitialized: boolean; modelId: string | null } {
    return {
      isInitialized: this.isInitialized,
      modelId: this.currentModelId,
    };
  }
}

// シングルトンインスタンス
export const whisperService = new WhisperService();

// モデルダウンロード用のユーティリティ
export async function downloadWhisperModel(
  model: WhisperModel,
  onProgress?: (progress: number) => void
): Promise<string> {
  // react-native-fsを使用してモデルをダウンロード
  const RNFS = await import('react-native-fs');
  
  const modelDir = `${RNFS.DocumentDirectoryPath}/whisper-models`;
  const modelPath = `${modelDir}/${model.id}.bin`;

  // ディレクトリが存在しない場合は作成
  const dirExists = await RNFS.exists(modelDir);
  if (!dirExists) {
    await RNFS.mkdir(modelDir);
  }

  // モデルが既にダウンロード済みか確認
  const modelExists = await RNFS.exists(modelPath);
  if (modelExists) {
    console.log('[WhisperService] Model already downloaded:', model.id);
    return modelPath;
  }

  // モデルをダウンロード
  console.log('[WhisperService] Downloading model:', model.id);
  
  const downloadResult = RNFS.downloadFile({
    fromUrl: model.url,
    toFile: modelPath,
    progress: (res) => {
      const progress = res.bytesWritten / res.contentLength;
      onProgress?.(progress);
    },
  });

  const result = await downloadResult.promise;
  
  if (result.statusCode === 200) {
    console.log('[WhisperService] Model downloaded successfully:', model.id);
    return modelPath;
  } else {
    throw new Error(`Failed to download model: ${result.statusCode}`);
  }
}

// モデルが存在するか確認
export async function checkWhisperModelExists(modelId: string): Promise<boolean> {
  try {
    const RNFS = await import('react-native-fs');
    const modelPath = `${RNFS.DocumentDirectoryPath}/whisper-models/${modelId}.bin`;
    return await RNFS.exists(modelPath);
  } catch {
    return false;
  }
}

// モデルパスを取得
export async function getWhisperModelPath(modelId: string): Promise<string | null> {
  try {
    const RNFS = await import('react-native-fs');
    const modelPath = `${RNFS.DocumentDirectoryPath}/whisper-models/${modelId}.bin`;
    const exists = await RNFS.exists(modelPath);
    return exists ? modelPath : null;
  } catch {
    return null;
  }
}

// モデルを削除
export async function deleteWhisperModel(modelId: string): Promise<boolean> {
  try {
    const RNFS = await import('react-native-fs');
    const modelPath = `${RNFS.DocumentDirectoryPath}/whisper-models/${modelId}.bin`;
    const exists = await RNFS.exists(modelPath);
    if (exists) {
      await RNFS.unlink(modelPath);
      console.log('[WhisperService] Model deleted:', modelId);
      return true;
    }
    return false;
  } catch (error) {
    console.error('[WhisperService] Failed to delete model:', error);
    return false;
  }
}
