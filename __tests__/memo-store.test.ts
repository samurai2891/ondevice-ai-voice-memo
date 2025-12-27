import { describe, it, expect, vi, beforeEach } from "vitest";
import { generateId } from "../lib/memo-store";
import { VoiceMemo, ChatMessage, ChatSession, AppSettings } from "../lib/types";

// Mock AsyncStorage
vi.mock("@react-native-async-storage/async-storage", () => ({
  default: {
    getItem: vi.fn(() => Promise.resolve(null)),
    setItem: vi.fn(() => Promise.resolve()),
    removeItem: vi.fn(() => Promise.resolve()),
  },
}));

describe("Memo Store", () => {
  describe("generateId", () => {
    it("should generate unique IDs", () => {
      const id1 = generateId();
      const id2 = generateId();
      expect(id1).not.toBe(id2);
    });

    it("should generate IDs with timestamp prefix", () => {
      const id = generateId();
      const parts = id.split("-");
      expect(parts.length).toBe(2);
      expect(Number(parts[0])).toBeGreaterThan(0);
    });
  });

  describe("VoiceMemo type", () => {
    it("should create a valid VoiceMemo object", () => {
      const memo: VoiceMemo = {
        id: generateId(),
        title: "Test Memo",
        createdAt: Date.now(),
        updatedAt: Date.now(),
        duration: 60,
        audioUri: "file://test.m4a",
        transcript: "Test transcript",
        summary: "Test summary",
        tags: ["test", "demo"],
        isPinned: false,
        status: "ready",
      };

      expect(memo.id).toBeDefined();
      expect(memo.title).toBe("Test Memo");
      expect(memo.duration).toBe(60);
      expect(memo.status).toBe("ready");
    });
  });

  describe("ChatMessage type", () => {
    it("should create a valid ChatMessage object", () => {
      const message: ChatMessage = {
        id: generateId(),
        role: "user",
        content: "Hello, AI!",
        timestamp: Date.now(),
      };

      expect(message.role).toBe("user");
      expect(message.content).toBe("Hello, AI!");
    });

    it("should support assistant role", () => {
      const message: ChatMessage = {
        id: generateId(),
        role: "assistant",
        content: "Hello! How can I help you?",
        timestamp: Date.now(),
      };

      expect(message.role).toBe("assistant");
    });
  });

  describe("ChatSession type", () => {
    it("should create a valid ChatSession object", () => {
      const session: ChatSession = {
        id: generateId(),
        title: "Test Session",
        messages: [],
        createdAt: Date.now(),
        updatedAt: Date.now(),
        type: "rag",
      };

      expect(session.type).toBe("rag");
      expect(session.messages).toHaveLength(0);
    });
  });

  describe("AppSettings type", () => {
    it("should create valid default settings", () => {
      const settings: AppSettings = {
        language: "ja",
        audioQuality: "high",
        autoTranscribe: true,
        autoSummarize: false,
        darkMode: "system",
      };

      expect(settings.language).toBe("ja");
      expect(settings.audioQuality).toBe("high");
      expect(settings.autoTranscribe).toBe(true);
    });
  });
});
