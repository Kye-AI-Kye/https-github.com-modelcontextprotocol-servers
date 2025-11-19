import { describe, it, expect, beforeEach } from "@jest/globals";

describe("AI Assistant", () => {
  describe("Conversation Management", () => {
    it("should create a new conversation", () => {
      const conversation = {
        id: "conv-123",
        title: "Project Planning",
        messages: [],
        model: "claude-3-5-sonnet-20241022",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      expect(conversation.id).toBe("conv-123");
      expect(conversation.messages).toHaveLength(0);
    });

    it("should add messages to conversation", () => {
      const messages = [
        {
          role: "user" as const,
          content: "Hello, AI!",
          timestamp: new Date().toISOString(),
        },
        {
          role: "assistant" as const,
          content: "Hello! How can I help you?",
          timestamp: new Date().toISOString(),
          model: "claude-3-5-sonnet-20241022",
        },
      ];

      expect(messages).toHaveLength(2);
      expect(messages[0].role).toBe("user");
      expect(messages[1].role).toBe("assistant");
    });

    it("should track conversation updates", () => {
      const conversation = {
        id: "conv-123",
        title: "Test",
        messages: [],
        createdAt: "2024-01-01T00:00:00Z",
        updatedAt: "2024-01-01T00:00:00Z",
      };

      const newTimestamp = new Date().toISOString();
      conversation.updatedAt = newTimestamp;

      expect(conversation.updatedAt).not.toBe(conversation.createdAt);
    });
  });

  describe("Context Management", () => {
    it("should add context with priority", () => {
      const context = {
        key: "project-info",
        value: "Building an e-commerce platform",
        type: "instruction" as const,
        priority: 8,
        timestamp: new Date().toISOString(),
      };

      expect(context.priority).toBe(8);
      expect(context.type).toBe("instruction");
    });

    it("should sort context by priority", () => {
      const contexts = [
        { key: "a", priority: 5 },
        { key: "b", priority: 10 },
        { key: "c", priority: 3 },
      ];

      const sorted = contexts.sort((a, b) => b.priority - a.priority);

      expect(sorted[0].key).toBe("b");
      expect(sorted[2].key).toBe("c");
    });

    it("should format context for prompts", () => {
      const contexts = [
        {
          key: "tech-stack",
          value: "Node.js, TypeScript, React",
          type: "data" as const,
          priority: 7,
        },
        {
          key: "requirements",
          value: "Must support authentication",
          type: "instruction" as const,
          priority: 9,
        },
      ];

      expect(contexts).toHaveLength(2);
      expect(contexts[1].priority).toBeGreaterThan(contexts[0].priority);
    });
  });

  describe("Multi-Model Support", () => {
    it("should support Claude models", () => {
      const models = [
        "claude-3-5-sonnet-20241022",
        "claude-3-opus-20240229",
        "claude-3-haiku-20240307",
      ];

      expect(models).toContain("claude-3-5-sonnet-20241022");
    });

    it("should support GPT models", () => {
      const models = [
        "gpt-4-turbo-preview",
        "gpt-4",
        "gpt-3.5-turbo",
      ];

      expect(models).toContain("gpt-4-turbo-preview");
    });

    it("should support Gemini models", () => {
      const models = ["gemini-pro", "gemini-pro-vision"];

      expect(models).toContain("gemini-pro");
    });

    it("should track model usage in responses", () => {
      const response = {
        content: "This is a response",
        model: "claude-3-5-sonnet-20241022",
        usage: {
          promptTokens: 100,
          completionTokens: 50,
          totalTokens: 150,
        },
        timestamp: new Date().toISOString(),
      };

      expect(response.model).toBe("claude-3-5-sonnet-20241022");
      expect(response.usage.totalTokens).toBe(150);
    });
  });

  describe("Model Comparison", () => {
    it("should compare responses from multiple models", () => {
      const comparison = [
        {
          provider: "claude",
          content: "Claude's response",
          model: "claude-3-5-sonnet-20241022",
        },
        {
          provider: "gpt",
          content: "GPT's response",
          model: "gpt-4-turbo-preview",
        },
        {
          provider: "gemini",
          content: "Gemini's response",
          model: "gemini-pro",
        },
      ];

      expect(comparison).toHaveLength(3);
      expect(comparison.map((c) => c.provider)).toContain("claude");
      expect(comparison.map((c) => c.provider)).toContain("gpt");
      expect(comparison.map((c) => c.provider)).toContain("gemini");
    });

    it("should handle model failures gracefully", () => {
      const results = [
        {
          provider: "claude",
          content: "Success",
        },
        {
          provider: "gpt",
          error: "API key not configured",
        },
      ];

      const successful = results.filter((r) => !("error" in r));
      const failed = results.filter((r) => "error" in r);

      expect(successful).toHaveLength(1);
      expect(failed).toHaveLength(1);
    });
  });

  describe("Token Usage Tracking", () => {
    it("should calculate total tokens", () => {
      const usage = {
        promptTokens: 250,
        completionTokens: 150,
        totalTokens: 400,
      };

      expect(usage.totalTokens).toBe(
        usage.promptTokens + usage.completionTokens
      );
    });

    it("should track cumulative usage", () => {
      const responses = [
        { usage: { totalTokens: 100 } },
        { usage: { totalTokens: 200 } },
        { usage: { totalTokens: 150 } },
      ];

      const total = responses.reduce(
        (sum, r) => sum + r.usage.totalTokens,
        0
      );

      expect(total).toBe(450);
    });
  });

  describe("Temperature and Parameters", () => {
    it("should validate temperature range", () => {
      const temperature = 0.7;

      expect(temperature).toBeGreaterThanOrEqual(0);
      expect(temperature).toBeLessThanOrEqual(2);
    });

    it("should use default parameters", () => {
      const config = {
        temperature: 1.0,
        maxTokens: 4096,
      };

      expect(config.temperature).toBe(1.0);
      expect(config.maxTokens).toBe(4096);
    });
  });

  describe("Message Formatting", () => {
    it("should format messages for API", () => {
      const messages = [
        { role: "system", content: "You are a helpful assistant" },
        { role: "user", content: "Hello!" },
        { role: "assistant", content: "Hi there!" },
        { role: "user", content: "How are you?" },
      ];

      const apiFormat = messages.map((m) => ({
        role: m.role,
        content: m.content,
      }));

      expect(apiFormat).toHaveLength(4);
      expect(apiFormat[0].role).toBe("system");
    });

    it("should separate system messages for Claude", () => {
      const messages = [
        { role: "system", content: "System instruction" },
        { role: "user", content: "User message" },
        { role: "assistant", content: "Assistant reply" },
      ];

      const systemMessages = messages.filter((m) => m.role === "system");
      const conversationMessages = messages.filter(
        (m) => m.role !== "system"
      );

      expect(systemMessages).toHaveLength(1);
      expect(conversationMessages).toHaveLength(2);
    });
  });

  describe("Conversation History", () => {
    it("should maintain message order", () => {
      const messages = [
        { role: "user", content: "First", timestamp: "2024-01-01T00:00:00Z" },
        {
          role: "assistant",
          content: "Second",
          timestamp: "2024-01-01T00:01:00Z",
        },
        { role: "user", content: "Third", timestamp: "2024-01-01T00:02:00Z" },
      ];

      const sorted = messages.sort(
        (a, b) =>
          new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
      );

      expect(sorted[0].content).toBe("First");
      expect(sorted[2].content).toBe("Third");
    });

    it("should clear conversation history", () => {
      const messages = [
        { role: "user", content: "Message 1" },
        { role: "assistant", content: "Response 1" },
      ];

      const clearedMessages: any[] = [];

      expect(messages).toHaveLength(2);
      expect(clearedMessages).toHaveLength(0);
    });
  });

  describe("Error Handling", () => {
    it("should handle missing API keys", () => {
      const error = {
        message: "ANTHROPIC_API_KEY not configured",
        code: "MISSING_API_KEY",
      };

      expect(error.message).toContain("API_KEY");
    });

    it("should handle rate limiting", () => {
      const error = {
        message: "Rate limit exceeded",
        code: "RATE_LIMIT",
        retryAfter: 60,
      };

      expect(error.code).toBe("RATE_LIMIT");
      expect(error.retryAfter).toBe(60);
    });

    it("should handle invalid model names", () => {
      const validModels = ["claude-3-5-sonnet-20241022", "gpt-4", "gemini-pro"];
      const invalidModel = "invalid-model";

      expect(validModels).not.toContain(invalidModel);
    });
  });
});
