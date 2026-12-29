import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import { createApp } from "../../src/app.js";
import { AppConfig } from "../../src/config/index.js";
import { AIProvider } from "../../src/providers/AIProvider.js";
import { ProviderUnavailableError } from "../../src/utils/errors.js";

const testConfig: AppConfig = {
  nodeEnv: "test",
  port: 5000,
  aiProvider: "ollama",
  aiDefaultModel: "qwen3:4b",
  aiApprovedModels: ["qwen3:4b"],
  ollamaBaseUrl: "http://127.0.0.1:11434",
  ollamaRequestTimeoutMs: 5000,
  ollamaKeepAlive: "30m",
  aiMaxMessages: 30,
  aiMaxInputChars: 30000,
  aiMaxOutputTokens: 2048,
  aiDefaultTemperature: 0.3,
  aiApiKey: "test-secret-key",
  allowedOrigins: ["http://localhost:3000"],
  logLevel: "error"
};

function createMockProvider(): AIProvider {
  return {
    chat: vi.fn(async () => ({
      content: "Mocked AI response",
      model: "qwen3:4b",
      usage: { inputTokens: 10, outputTokens: 5 },
      finishReason: "stop"
    })),
    generate: vi.fn(async () => ({
      content: "Mocked generated text",
      model: "qwen3:4b",
      usage: { inputTokens: 8, outputTokens: 4 },
      finishReason: "stop"
    }))
  };
}

describe("QIT AI Backend", () => {
  it("GET /api/v1/health returns service status", async () => {
    const app = createApp(testConfig, createMockProvider());
    const res = await request(app).get("/api/v1/health");

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe("running");
    expect(res.body.requestId).toBeTruthy();
  });

  it("rejects unauthenticated requests to /api/v1/ai/models", async () => {
    const app = createApp(testConfig, createMockProvider());
    const res = await request(app).get("/api/v1/ai/models");

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe("UNAUTHORIZED");
  });

  it("GET /api/v1/ai/models returns approved models with valid API key", async () => {
    const app = createApp(testConfig, createMockProvider());
    const res = await request(app)
      .get("/api/v1/ai/models")
      .set("x-api-key", "test-secret-key");

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.models).toEqual([
      { id: "qwen3:4b", capabilities: ["chat", "generate"] }
    ]);
  });

  it("POST /api/v1/ai/chat returns normalized response", async () => {
    const provider = createMockProvider();
    const app = createApp(testConfig, provider);
    const res = await request(app)
      .post("/api/v1/ai/chat")
      .set("Authorization", "Bearer test-secret-key")
      .send({
        messages: [{ role: "user", content: "Hello" }],
        model: "qwen3:4b"
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.content).toBe("Mocked AI response");
    expect(provider.chat).toHaveBeenCalledTimes(1);
  });

  it("POST /api/v1/ai/chat rejects unapproved models", async () => {
    const app = createApp(testConfig, createMockProvider());
    const res = await request(app)
      .post("/api/v1/ai/chat")
      .set("x-api-key", "test-secret-key")
      .send({
        messages: [{ role: "user", content: "Hello" }],
        model: "gpt-4o"
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe("AI_MODEL_NOT_APPROVED");
  });

  it("POST /api/v1/ai/chat rejects empty messages", async () => {
    const app = createApp(testConfig, createMockProvider());
    const res = await request(app)
      .post("/api/v1/ai/chat")
      .set("x-api-key", "test-secret-key")
      .send({ messages: [] });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("POST /api/v1/ai/generate returns generated text", async () => {
    const app = createApp(testConfig, createMockProvider());
    const res = await request(app)
      .post("/api/v1/ai/generate")
      .set("x-api-key", "test-secret-key")
      .send({ prompt: "Explain inventory management." });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.content).toBe("Mocked generated text");
  });

  it("returns 503 when provider is unavailable", async () => {
    const provider = createMockProvider();
    provider.chat = vi.fn(async () => {
      throw new ProviderUnavailableError();
    });
    const app = createApp(testConfig, provider);

    const res = await request(app)
      .post("/api/v1/ai/chat")
      .set("x-api-key", "test-secret-key")
      .send({ messages: [{ role: "user", content: "Hello" }] });

    expect(res.status).toBe(503);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe("AI_PROVIDER_UNAVAILABLE");
  });
});
