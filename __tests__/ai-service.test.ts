import { describe, it, expect } from "vitest";
import {
  streamAIResponse,
  transcribeAudio,
  generateSummary,
  analyzeImage,
  AVAILABLE_MODELS,
} from "../lib/ai-service";
import { ChatMessage } from "../lib/types";

describe("AI Service", () => {
  describe("streamAIResponse", () => {
    it("should stream response for user message", async () => {
      const messages: ChatMessage[] = [
        {
          id: "1",
          role: "user",
          content: "こんにちは",
          timestamp: Date.now(),
        },
      ];

      let response = "";
      for await (const chunk of streamAIResponse(messages)) {
        response += chunk;
      }

      expect(response.length).toBeGreaterThan(0);
      expect(response).toContain("こんにちは");
    });

    it("should handle empty messages", async () => {
      const messages: ChatMessage[] = [];

      let response = "";
      for await (const chunk of streamAIResponse(messages)) {
        response += chunk;
      }

      expect(response).toContain("エラー");
    });

    it("should use context for memo chat", async () => {
      const messages: ChatMessage[] = [
        {
          id: "1",
          role: "user",
          content: "要約してください",
          timestamp: Date.now(),
        },
      ];

      const context = "これはテストの文字起こしです。";
      let response = "";
      for await (const chunk of streamAIResponse(messages, context)) {
        response += chunk;
      }

      expect(response).toContain("要約");
    });
  });

  describe("transcribeAudio", () => {
    it("should return mock transcript", async () => {
      const transcript = await transcribeAudio("file://test.m4a");
      
      expect(transcript.length).toBeGreaterThan(0);
      expect(transcript).toContain("WhisperKit");
    });
  });

  describe("generateSummary", () => {
    it("should return mock summary", async () => {
      const summary = await generateSummary("Test transcript content");
      
      expect(summary.length).toBeGreaterThan(0);
      expect(summary).toContain("要約");
    });
  });

  describe("analyzeImage", () => {
    it("should stream image analysis response", async () => {
      let response = "";
      for await (const chunk of analyzeImage("file://test.jpg", "この画像は何？")) {
        response += chunk;
      }

      expect(response.length).toBeGreaterThan(0);
      expect(response).toContain("画像");
    });
  });

  describe("AVAILABLE_MODELS", () => {
    it("should have required models", () => {
      expect(AVAILABLE_MODELS.length).toBe(3);
      
      const whisperModel = AVAILABLE_MODELS.find((m) => m.type === "whisper");
      expect(whisperModel).toBeDefined();
      expect(whisperModel?.name).toContain("Whisper");

      const vlmModel = AVAILABLE_MODELS.find((m) => m.type === "vlm");
      expect(vlmModel).toBeDefined();
      expect(vlmModel?.name).toContain("Qwen");

      const embeddingModel = AVAILABLE_MODELS.find((m) => m.type === "embedding");
      expect(embeddingModel).toBeDefined();
      expect(embeddingModel?.name).toContain("Ruri");
    });

    it("should have valid model sizes", () => {
      for (const model of AVAILABLE_MODELS) {
        expect(model.size).toBeGreaterThan(0);
        expect(model.version).toBeDefined();
      }
    });
  });
});
