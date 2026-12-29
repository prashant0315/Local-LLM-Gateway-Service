import { beforeEach, describe, expect, it, vi } from "vitest";
import { loadConfig } from "../../src/config/index.js";
import { OllamaProvider } from "../../src/providers/OllamaProvider.js";

const mockChat = vi.fn();
const mockGenerate = vi.fn();

vi.mock("ollama", () => ({
  Ollama: class MockOllama {
    chat = mockChat;
    generate = mockGenerate;
  }
}));

describe("OllamaProvider", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("passes keep_alive and logs safe timing metrics for chat", async () => {
    mockChat.mockResolvedValueOnce({
      model: "qwen3:4b",
      message: { role: "assistant", content: "Hello!" },
      done: true,
      done_reason: "stop",
      load_duration: 38_000_000_000,
      prompt_eval_duration: 190_000_000,
      eval_duration: 9_000_000_000,
      prompt_eval_count: 11,
      eval_count: 252
    });
    const infoSpy = vi.spyOn(console, "info").mockImplementation(() => {});

    const provider = new OllamaProvider({
      baseUrl: "http://127.0.0.1:11434",
      defaultModel: "qwen3:4b",
      defaultTemperature: 0.3,
      maxOutputTokens: 2048,
      timeoutMs: 120000,
      keepAlive: "30m"
    });

    const result = await provider.chat([{ role: "user", content: "Secret user prompt" }]);

    expect(mockChat).toHaveBeenCalledWith(
      expect.objectContaining({
        model: "qwen3:4b",
        stream: false,
        keep_alive: "30m"
      })
    );
    expect(result).toEqual({
      content: "Hello!",
      model: "qwen3:4b",
      usage: { inputTokens: 11, outputTokens: 252 },
      finishReason: "stop"
    });

    expect(infoSpy).toHaveBeenCalledTimes(1);
    const rawLog = String(infoSpy.mock.calls[0]?.[0]);
    expect(rawLog).not.toContain("Secret user prompt");
    expect(rawLog).not.toContain("Hello!");
    const logged = JSON.parse(rawLog);
    expect(logged).toMatchObject({
      event: "ollama_inference",
      operation: "chat",
      model: "qwen3:4b",
      loadMs: 38000,
      promptEvalMs: 190,
      evalMs: 9000,
      inputTokens: 11,
      outputTokens: 252,
      tokensPerSec: 28
    });

    infoSpy.mockRestore();
  });

  it("passes numeric keep_alive for generate", async () => {
    mockGenerate.mockResolvedValueOnce({
      model: "qwen3:4b",
      response: "Generated text",
      done: true,
      done_reason: "stop",
      load_duration: 30_000_000,
      prompt_eval_duration: 40_000_000,
      eval_duration: 1_000_000_000,
      prompt_eval_count: 5,
      eval_count: 25
    });
    const infoSpy = vi.spyOn(console, "info").mockImplementation(() => {});

    const provider = new OllamaProvider({
      baseUrl: "http://127.0.0.1:11434",
      defaultModel: "qwen3:4b",
      defaultTemperature: 0.3,
      maxOutputTokens: 512,
      timeoutMs: 120000,
      keepAlive: -1
    });

    const result = await provider.generate("Hello");

    expect(mockGenerate).toHaveBeenCalledWith(
      expect.objectContaining({
        model: "qwen3:4b",
        stream: false,
        keep_alive: -1
      })
    );
    expect(result.content).toBe("Generated text");
    infoSpy.mockRestore();
  });
});

describe("loadConfig OLLAMA_KEEP_ALIVE", () => {
  it("defaults to 30m and parses numeric values", () => {
    const baseEnv = { AI_API_KEY: "test-key" };
    expect(loadConfig(baseEnv).ollamaKeepAlive).toBe("30m");
    expect(loadConfig({ ...baseEnv, OLLAMA_KEEP_ALIVE: "1h" }).ollamaKeepAlive).toBe("1h");
    expect(loadConfig({ ...baseEnv, OLLAMA_KEEP_ALIVE: "-1" }).ollamaKeepAlive).toBe(-1);
  });
});
