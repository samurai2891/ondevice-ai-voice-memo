import React, { createContext, useContext, useReducer, useEffect, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { VoiceMemo, ChatSession, AppSettings, ChatMessage } from './types';

// Storage keys
const STORAGE_KEYS = {
  MEMOS: 'voice_memos',
  CHAT_SESSIONS: 'chat_sessions',
  SETTINGS: 'app_settings',
};

// Default settings
const defaultSettings: AppSettings = {
  language: 'ja',
  audioQuality: 'high',
  autoTranscribe: true,
  autoSummarize: false,
  darkMode: 'system',
};

// State type
interface MemoState {
  memos: VoiceMemo[];
  chatSessions: ChatSession[];
  settings: AppSettings;
  isLoading: boolean;
}

// Action types
type MemoAction =
  | { type: 'SET_MEMOS'; payload: VoiceMemo[] }
  | { type: 'ADD_MEMO'; payload: VoiceMemo }
  | { type: 'UPDATE_MEMO'; payload: { id: string; updates: Partial<VoiceMemo> } }
  | { type: 'DELETE_MEMO'; payload: string }
  | { type: 'SET_CHAT_SESSIONS'; payload: ChatSession[] }
  | { type: 'ADD_CHAT_SESSION'; payload: ChatSession }
  | { type: 'UPDATE_CHAT_SESSION'; payload: { id: string; updates: Partial<ChatSession> } }
  | { type: 'ADD_MESSAGE_TO_SESSION'; payload: { sessionId: string; message: ChatMessage } }
  | { type: 'SET_SETTINGS'; payload: AppSettings }
  | { type: 'UPDATE_SETTINGS'; payload: Partial<AppSettings> }
  | { type: 'SET_LOADING'; payload: boolean };

// Reducer
function memoReducer(state: MemoState, action: MemoAction): MemoState {
  switch (action.type) {
    case 'SET_MEMOS':
      return { ...state, memos: action.payload };
    case 'ADD_MEMO':
      return { ...state, memos: [action.payload, ...state.memos] };
    case 'UPDATE_MEMO':
      return {
        ...state,
        memos: state.memos.map((memo) =>
          memo.id === action.payload.id
            ? { ...memo, ...action.payload.updates, updatedAt: Date.now() }
            : memo
        ),
      };
    case 'DELETE_MEMO':
      return {
        ...state,
        memos: state.memos.filter((memo) => memo.id !== action.payload),
      };
    case 'SET_CHAT_SESSIONS':
      return { ...state, chatSessions: action.payload };
    case 'ADD_CHAT_SESSION':
      return { ...state, chatSessions: [action.payload, ...state.chatSessions] };
    case 'UPDATE_CHAT_SESSION':
      return {
        ...state,
        chatSessions: state.chatSessions.map((session) =>
          session.id === action.payload.id
            ? { ...session, ...action.payload.updates, updatedAt: Date.now() }
            : session
        ),
      };
    case 'ADD_MESSAGE_TO_SESSION':
      return {
        ...state,
        chatSessions: state.chatSessions.map((session) =>
          session.id === action.payload.sessionId
            ? {
                ...session,
                messages: [...session.messages, action.payload.message],
                updatedAt: Date.now(),
              }
            : session
        ),
      };
    case 'SET_SETTINGS':
      return { ...state, settings: action.payload };
    case 'UPDATE_SETTINGS':
      return { ...state, settings: { ...state.settings, ...action.payload } };
    case 'SET_LOADING':
      return { ...state, isLoading: action.payload };
    default:
      return state;
  }
}

// Context
interface MemoContextType {
  state: MemoState;
  addMemo: (memo: VoiceMemo) => Promise<void>;
  updateMemo: (id: string, updates: Partial<VoiceMemo>) => Promise<void>;
  deleteMemo: (id: string) => Promise<void>;
  addChatSession: (session: ChatSession) => Promise<void>;
  updateChatSession: (id: string, updates: Partial<ChatSession>) => Promise<void>;
  addMessageToSession: (sessionId: string, message: ChatMessage) => Promise<void>;
  updateSettings: (updates: Partial<AppSettings>) => Promise<void>;
  getMemoById: (id: string) => VoiceMemo | undefined;
  getChatSessionById: (id: string) => ChatSession | undefined;
}

const MemoContext = createContext<MemoContextType | null>(null);

// Provider
export function MemoProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(memoReducer, {
    memos: [],
    chatSessions: [],
    settings: defaultSettings,
    isLoading: true,
  });

  // Load data from AsyncStorage on mount
  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [memosJson, sessionsJson, settingsJson] = await Promise.all([
        AsyncStorage.getItem(STORAGE_KEYS.MEMOS),
        AsyncStorage.getItem(STORAGE_KEYS.CHAT_SESSIONS),
        AsyncStorage.getItem(STORAGE_KEYS.SETTINGS),
      ]);

      if (memosJson) {
        dispatch({ type: 'SET_MEMOS', payload: JSON.parse(memosJson) });
      }
      if (sessionsJson) {
        dispatch({ type: 'SET_CHAT_SESSIONS', payload: JSON.parse(sessionsJson) });
      }
      if (settingsJson) {
        dispatch({ type: 'SET_SETTINGS', payload: JSON.parse(settingsJson) });
      }
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  };

  const saveMemos = async (memos: VoiceMemo[]) => {
    await AsyncStorage.setItem(STORAGE_KEYS.MEMOS, JSON.stringify(memos));
  };

  const saveChatSessions = async (sessions: ChatSession[]) => {
    await AsyncStorage.setItem(STORAGE_KEYS.CHAT_SESSIONS, JSON.stringify(sessions));
  };

  const saveSettings = async (settings: AppSettings) => {
    await AsyncStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
  };

  const addMemo = async (memo: VoiceMemo) => {
    dispatch({ type: 'ADD_MEMO', payload: memo });
    await saveMemos([memo, ...state.memos]);
  };

  const updateMemo = async (id: string, updates: Partial<VoiceMemo>) => {
    dispatch({ type: 'UPDATE_MEMO', payload: { id, updates } });
    const updatedMemos = state.memos.map((memo) =>
      memo.id === id ? { ...memo, ...updates, updatedAt: Date.now() } : memo
    );
    await saveMemos(updatedMemos);
  };

  const deleteMemo = async (id: string) => {
    dispatch({ type: 'DELETE_MEMO', payload: id });
    const filteredMemos = state.memos.filter((memo) => memo.id !== id);
    await saveMemos(filteredMemos);
  };

  const addChatSession = async (session: ChatSession) => {
    dispatch({ type: 'ADD_CHAT_SESSION', payload: session });
    await saveChatSessions([session, ...state.chatSessions]);
  };

  const updateChatSession = async (id: string, updates: Partial<ChatSession>) => {
    dispatch({ type: 'UPDATE_CHAT_SESSION', payload: { id, updates } });
    const updatedSessions = state.chatSessions.map((session) =>
      session.id === id ? { ...session, ...updates, updatedAt: Date.now() } : session
    );
    await saveChatSessions(updatedSessions);
  };

  const addMessageToSession = async (sessionId: string, message: ChatMessage) => {
    dispatch({ type: 'ADD_MESSAGE_TO_SESSION', payload: { sessionId, message } });
    const updatedSessions = state.chatSessions.map((session) =>
      session.id === sessionId
        ? { ...session, messages: [...session.messages, message], updatedAt: Date.now() }
        : session
    );
    await saveChatSessions(updatedSessions);
  };

  const updateSettings = async (updates: Partial<AppSettings>) => {
    dispatch({ type: 'UPDATE_SETTINGS', payload: updates });
    const newSettings = { ...state.settings, ...updates };
    await saveSettings(newSettings);
  };

  const getMemoById = (id: string) => state.memos.find((memo) => memo.id === id);
  const getChatSessionById = (id: string) => state.chatSessions.find((session) => session.id === id);

  return (
    <MemoContext.Provider
      value={{
        state,
        addMemo,
        updateMemo,
        deleteMemo,
        addChatSession,
        updateChatSession,
        addMessageToSession,
        updateSettings,
        getMemoById,
        getChatSessionById,
      }}
    >
      {children}
    </MemoContext.Provider>
  );
}

// Hook
export function useMemoStore() {
  const context = useContext(MemoContext);
  if (!context) {
    throw new Error('useMemoStore must be used within a MemoProvider');
  }
  return context;
}

// Generate unique ID
export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}
