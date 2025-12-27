import { describe, it, expect, beforeEach } from "vitest";
import {
  streamAIResponse,
  transcribeAudio,
  generateSummary,
  analyzeImage,
  WHISPER_MODELS,
  LLAMA_MODELS,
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
      // モック実装のテキストを確認
      expect(transcript).toContain("whisper");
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

  describe("WHISPER_MODELS", () => {
    it("should have whisper models defined", () => {
      expect(WHISPER_MODELS.length).toBeGreaterThan(0);
      
      const tinyModel = WHISPER_MODELS.find((m) => m.id === "tiny");
      expect(tinyModel).toBeDefined();
      expect(tinyModel?.name).toContain("Whisper");
    });

    it("should have valid model URLs", () => {
      for (const model of WHISPER_MODELS) {
        expect(model.url).toContain("huggingface");
        expect(model.size).toBeDefined();
      }
    });
  });

  describe("LLAMA_MODELS", () => {
    it("should have llama models defined", () => {
      expect(LLAMA_MODELS.length).toBeGreaterThan(0);
      
      const qwenModel = LLAMA_MODELS.find((m) => m.id.includes("qwen"));
      expect(qwenModel).toBeDefined();
    });

    it("should have valid model capabilities", () => {
      for (const model of LLAMA_MODELS) {
        expect(model.capabilities).toBeDefined();
        expect(model.capabilities.length).toBeGreaterThan(0);
        expect(model.capabilities).toContain("text");
      }
    });

    it("should have vision model with mmproj", () => {
      const visionModel = LLAMA_MODELS.find((m) => m.capabilities.includes("vision"));
      expect(visionModel).toBeDefined();
      expect(visionModel?.mmprojUrl).toBeDefined();
    });
  });
});
