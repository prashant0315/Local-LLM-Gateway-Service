import { Ollama } from "ollama";
import {
  AIMessage,
  AIProvider,
  ChatOptions,
  ChatResult,
  GenerateOptions
} from "./AIProvider.js";
import { ProviderTimeoutError, ProviderUnavailableError } from "../utils/errors.js";

export interface OllamaProviderConfig {
  baseUrl: string;
  defaultModel: string;
  defaultTemperature: number;
  maxOutputTokens: number;
  timeoutMs: number;
  keepAlive?: string | number;
}

interface OllamaTimingResponse {
  model?: string;
  load_duration?: number;
  prompt_eval_duration?: number;
  eval_duration?: number;
  prompt_eval_count?: number;
  eval_count?: number;
}

export class OllamaProvider implements AIProvider {
  private readonly client: Ollama;
  private readonly config: OllamaProviderConfig;

  constructor(config: OllamaProviderConfig) {
    this.config = config;
    this.client = new Ollama({ host: config.baseUrl });
  }

  async chat(messages: AIMessage[], options?: ChatOptions): Promise<ChatResult> {
    const model = options?.model ?? this.config.defaultModel;
    const temperature = options?.temperature ?? this.config.defaultTemperature;
    const maxTokens = options?.maxTokens ?? this.config.maxOutputTokens;

    const startMs = Date.now();
    try {
      const response = await this.withTimeout(
        this.client.chat({
          model,
          messages,
          stream: false,
          ...(this.config.keepAlive !== undefined ? { keep_alive: this.config.keepAlive } : {}),
          options: {
            temperature,
            num_predict: maxTokens
          }
        })
      );

      this.logTiming("chat", response.model ?? model, response, Date.now() - startMs);

      return {
        content: response.message.content,
        model: response.model,
        usage: {
          inputTokens: response.prompt_eval_count,
          outputTokens: response.eval_count
        },
        finishReason: response.done_reason ?? (response.done ? "stop" : undefined)
      };
    } catch (error) {
      throw this.normalizeError(error);
    }
  }

  async generate(prompt: string, options?: GenerateOptions): Promise<ChatResult> {
    const model = options?.model ?? this.config.defaultModel;
    const temperature = options?.temperature ?? this.config.defaultTemperature;
    const maxTokens = options?.maxTokens ?? this.config.maxOutputTokens;

    const startMs = Date.now();
    try {
      const response = await this.withTimeout(
        this.client.generate({
          model,
          prompt,
          stream: false,
          ...(this.config.keepAlive !== undefined ? { keep_alive: this.config.keepAlive } : {}),
          options: {
            temperature,
            num_predict: maxTokens
          }
        })
      );

      this.logTiming("generate", response.model ?? model, response, Date.now() - startMs);

      return {
        content: response.response ?? "",
        model: response.model,
        usage: {
          inputTokens: response.prompt_eval_count,
          outputTokens: response.eval_count
        },
        finishReason: response.done_reason ?? (response.done ? "stop" : undefined)
      };
    } catch (error) {
      throw this.normalizeError(error);
    }
  }

  private async withTimeout<T>(promise: Promise<T>): Promise<T> {
    let timer: NodeJS.Timeout | undefined;
    const timeoutPromise = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        reject(new ProviderTimeoutError());
      }, this.config.timeoutMs);
    });

    try {
      return await Promise.race([promise, timeoutPromise]);
    } finally {
      if (timer) {
        clearTimeout(timer);
      }
    }
  }

  private logTiming(
    operation: "chat" | "generate",
    model: string,
    response: OllamaTimingResponse,
    wallMs: number
  ): void {
    const loadMs =
      response.load_duration !== undefined
        ? Math.round(response.load_duration / 1e6)
        : undefined;
    const promptEvalMs =
      response.prompt_eval_duration !== undefined
        ? Math.round(response.prompt_eval_duration / 1e6)
        : undefined;
    const evalMs =
      response.eval_duration !== undefined
        ? Math.round(response.eval_duration / 1e6)
        : undefined;
    const tokensPerSec =
      response.eval_count !== undefined &&
      response.eval_duration !== undefined &&
      response.eval_duration > 0
        ? Number((response.eval_count / (response.eval_duration / 1e9)).toFixed(1))
        : undefined;

    console.info(
      JSON.stringify({
        event: "ollama_inference",
        operation,
        model,
        wallMs,
        loadMs,
        promptEvalMs,
        evalMs,
        inputTokens: response.prompt_eval_count,
        outputTokens: response.eval_count,
        tokensPerSec
      })
    );
  }

  private normalizeError(error: unknown): Error {
    if (error instanceof ProviderTimeoutError || error instanceof ProviderUnavailableError) {
      return error;
    }
    return new ProviderUnavailableError();
  }
}
