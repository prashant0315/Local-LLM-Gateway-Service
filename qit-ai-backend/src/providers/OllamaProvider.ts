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

    try {
      const response = await this.withTimeout(
        this.client.chat({
          model,
          messages,
          stream: false,
          options: {
            temperature,
            num_predict: maxTokens
          }
        })
      );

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

    try {
      const response = await this.withTimeout(
        this.client.generate({
          model,
          prompt,
          stream: false,
          options: {
            temperature,
            num_predict: maxTokens
          }
        })
      );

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

  private normalizeError(error: unknown): Error {
    if (error instanceof ProviderTimeoutError || error instanceof ProviderUnavailableError) {
      return error;
    }
    return new ProviderUnavailableError();
  }
}
