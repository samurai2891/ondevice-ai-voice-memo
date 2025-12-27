/**
 * llama.rn型定義
 */
declare module 'llama.rn' {
  export interface LlamaContext {
    completion: (
      params: CompletionParams,
      callback?: (data: CompletionChunk) => void
    ) => Promise<CompletionResult>;
    tokenize: (content: string) => Promise<number[]>;
    detokenize: (tokens: number[]) => Promise<string>;
    embedding: (content: string) => Promise<number[]>;
    rerank: (
      query: string,
      documents: string[],
      params?: RerankParams
    ) => Promise<RerankResult[]>;
    initMultimodal: (options: MultimodalInitOptions) => Promise<boolean>;
    releaseMultimodal: () => Promise<void>;
    isMultimodalEnabled: () => Promise<boolean>;
    getMultimodalSupport: () => Promise<MultimodalSupport>;
    release: () => Promise<void>;
    saveSession: (path: string) => Promise<void>;
    loadSession: (path: string) => Promise<void>;
  }

  export interface LlamaInitOptions {
    model: string;
    use_mlock?: boolean;
    use_mmap?: boolean;
    n_ctx?: number;
    n_batch?: number;
    n_threads?: number;
    n_gpu_layers?: number;
    embedding?: boolean;
    flash_attn?: boolean;
    cache_type_k?: string;
    cache_type_v?: string;
    ctx_shift?: boolean;
    devices?: string[];
  }

  export interface CompletionParams {
    prompt?: string;
    messages?: ChatMessage[];
    n_predict?: number;
    temperature?: number;
    top_k?: number;
    top_p?: number;
    min_p?: number;
    typical_p?: number;
    penalty_last_n?: number;
    penalty_repeat?: number;
    penalty_freq?: number;
    penalty_present?: number;
    mirostat?: number;
    mirostat_tau?: number;
    mirostat_eta?: number;
    seed?: number;
    stop?: string[];
    grammar?: string;
    json_schema?: object;
    response_format?: ResponseFormat;
    tools?: Tool[];
    tool_choice?: string | ToolChoice;
  }

  export interface ChatMessage {
    role: 'system' | 'user' | 'assistant' | 'tool';
    content: string | MessageContent[];
    name?: string;
    tool_call_id?: string;
    tool_calls?: ToolCall[];
  }

  export interface MessageContent {
    type: 'text' | 'image_url' | 'input_audio';
    text?: string;
    image_url?: {
      url: string;
    };
    input_audio?: {
      data?: string;
      url?: string;
      format?: 'wav' | 'mp3';
    };
  }

  export interface CompletionChunk {
    token: string;
  }

  export interface CompletionResult {
    text: string;
    tokens_predicted: number;
    tokens_evaluated: number;
    truncated: boolean;
    stopped_eos: boolean;
    stopped_word: boolean;
    stopped_limit: boolean;
    stopping_word: string;
    timings: CompletionTimings;
    tool_calls?: ToolCall[];
  }

  export interface CompletionTimings {
    prompt_n: number;
    prompt_ms: number;
    prompt_per_token_ms: number;
    prompt_per_second: number;
    predicted_n: number;
    predicted_ms: number;
    predicted_per_token_ms: number;
    predicted_per_second: number;
  }

  export interface MultimodalInitOptions {
    path: string;
    use_gpu?: boolean;
  }

  export interface MultimodalSupport {
    vision: boolean;
    audio: boolean;
  }

  export interface RerankParams {
    top_n?: number;
  }

  export interface RerankResult {
    index: number;
    score: number;
  }

  export interface ResponseFormat {
    type: 'text' | 'json_object' | 'json_schema';
    json_schema?: {
      name: string;
      schema: object;
      strict?: boolean;
    };
  }

  export interface Tool {
    type: 'function';
    function: {
      name: string;
      description?: string;
      parameters?: object;
    };
  }

  export interface ToolChoice {
    type: 'function';
    function: {
      name: string;
    };
  }

  export interface ToolCall {
    id: string;
    type: 'function';
    function: {
      name: string;
      arguments: string;
    };
  }

  export interface ModelInfo {
    name: string;
    arch: string;
    quant: string;
    n_params: number;
    n_vocab: number;
    n_ctx_train: number;
    n_embd: number;
    n_layer: number;
    n_head: number;
    n_head_kv: number;
    n_ff: number;
    rope_freq_base: number;
    rope_freq_scale: number;
  }

  export interface LlamaInitResult extends LlamaContext {
    gpu: boolean;
    reasonNoGPU?: string;
    devices?: string[];
    model: ModelInfo;
  }

  export function initLlama(options: LlamaInitOptions): Promise<LlamaInitResult>;
  export function loadLlamaModelInfo(modelPath: string): Promise<ModelInfo>;
  export function releaseAllLlama(): Promise<void>;
}
