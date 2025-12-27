/**
 * whisper.rn型定義
 */
declare module 'whisper.rn' {
  export interface TranscribeSegment {
    text: string;
    t0: number;
    t1: number;
  }

  export interface TranscribeResult {
    result: string;
    segments: TranscribeSegment[];
  }

  export interface TranscribeOptions {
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

  export interface WhisperContext {
    transcribe: (
      filePath: string | number,
      options?: TranscribeOptions
    ) => { stop: () => void; promise: Promise<TranscribeResult> };
    release: () => Promise<void>;
  }

  export interface WhisperInitOptions {
    filePath: string | number;
    coreMLModelAsset?: {
      filename: string;
      assets: number[];
    };
    useGpu?: boolean;
    useCoreMLIos?: boolean;
    nThreads?: number;
  }

  export function initWhisper(options: WhisperInitOptions): Promise<WhisperContext>;
  export function releaseAllWhisper(): Promise<void>;

  // VAD関連
  export interface VadContext {
    detectSpeech: (
      filePath: string | number,
      options?: VadOptions
    ) => Promise<VadSegment[]>;
    detectSpeechData: (
      base64AudioData: string,
      options?: VadOptions
    ) => Promise<VadSegment[]>;
    release: () => Promise<void>;
  }

  export interface VadOptions {
    threshold?: number;
    minSpeechDurationMs?: number;
    minSilenceDurationMs?: number;
    maxSpeechDurationS?: number;
    speechPadMs?: number;
    samplesOverlap?: number;
  }

  export interface VadSegment {
    t0: number;
    t1: number;
  }

  export interface VadInitOptions {
    filePath: string | number;
    useGpu?: boolean;
    nThreads?: number;
  }

  export function initWhisperVad(options: VadInitOptions): Promise<VadContext>;
  export function releaseAllWhisperVad(): Promise<void>;
}

declare module 'whisper.rn/realtime-transcription' {
  import type { WhisperContext, VadContext, TranscribeOptions, TranscribeSegment } from 'whisper.rn';

  export interface AudioStreamInterface {
    start: () => Promise<void>;
    stop: () => Promise<void>;
    onData: (callback: (data: string) => void) => void;
  }

  export interface FileSystemInterface {
    DocumentDirectoryPath: string;
    exists: (path: string) => Promise<boolean>;
    mkdir: (path: string) => Promise<void>;
    writeFile: (path: string, data: string, encoding?: string) => Promise<void>;
    readFile: (path: string, encoding?: string) => Promise<string>;
    unlink: (path: string) => Promise<void>;
  }

  export interface RealtimeTranscriberOptions {
    audioSliceSec?: number;
    vadPreset?: 'default' | 'sensitive' | 'aggressive';
    autoSliceOnSpeechEnd?: boolean;
    transcribeOptions?: TranscribeOptions;
  }

  export interface RealtimeTranscriberCallbacks {
    onTranscribe?: (event: { data?: { result: string; segments: TranscribeSegment[] } }) => void;
    onVad?: (event: { type: string; confidence: number }) => void;
    onStatusChange?: (isActive: boolean) => void;
    onError?: (error: Error) => void;
  }

  export interface RealtimeTranscriberDependencies {
    whisperContext: WhisperContext;
    vadContext: VadContext;
    audioStream: AudioStreamInterface;
    fs: FileSystemInterface;
  }

  export class RealtimeTranscriber {
    constructor(
      dependencies: RealtimeTranscriberDependencies,
      options: RealtimeTranscriberOptions,
      callbacks: RealtimeTranscriberCallbacks
    );
    start(): Promise<void>;
    stop(): Promise<void>;
  }
}

declare module 'whisper.rn/realtime-transcription/adapters' {
  import type { AudioStreamInterface } from 'whisper.rn/realtime-transcription';

  export class AudioPcmStreamAdapter implements AudioStreamInterface {
    start(): Promise<void>;
    stop(): Promise<void>;
    onData(callback: (data: string) => void): void;
  }
}
