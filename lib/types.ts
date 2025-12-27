// メモデータの型定義

export interface VoiceMemo {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  duration: number; // 秒
  audioUri?: string;
  transcript?: string;
  summary?: string;
  tags: string[];
  isPinned: boolean;
  status: 'recording' | 'processing' | 'ready' | 'error';
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: number;
  memoId?: string; // メモ内チャットの場合
  attachments?: Attachment[];
}

export interface Attachment {
  id: string;
  type: 'image' | 'audio';
  uri: string;
  caption?: string;
}

export interface ChatSession {
  id: string;
  title: string;
  messages: ChatMessage[];
  createdAt: number;
  updatedAt: number;
  type: 'memo' | 'rag' | 'vision';
  memoId?: string;
}

export interface AIModel {
  id: string;
  name: string;
  type: 'whisper' | 'llm' | 'vlm' | 'embedding';
  size: number; // bytes
  isDownloaded: boolean;
  downloadProgress?: number;
  version: string;
}

export interface AppSettings {
  language: 'ja' | 'en';
  audioQuality: 'low' | 'medium' | 'high';
  autoTranscribe: boolean;
  autoSummarize: boolean;
  darkMode: 'system' | 'light' | 'dark';
}

export interface AppState {
  memos: VoiceMemo[];
  chatSessions: ChatSession[];
  models: AIModel[];
  settings: AppSettings;
  currentMemoId: string | null;
  currentChatSessionId: string | null;
  isRecording: boolean;
}
