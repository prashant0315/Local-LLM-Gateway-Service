import { AppConfig } from "../config/index.js";
import {
  AIMessage,
  AIProvider,
  ChatOptions,
  ChatResult,
  GenerateOptions
} from "../providers/AIProvider.js";
import { ModelNotApprovedError, ValidationError } from "../utils/errors.js";

export class ChatService {
  private readonly provider: AIProvider;
  private readonly config: AppConfig;

  constructor(provider: AIProvider, config: AppConfig) {
    this.provider = provider;
    this.config = config;
  }

  getApprovedModels(): string[] {
    return [...this.config.aiApprovedModels];
  }

  async sendMessage(messages: AIMessage[], options?: ChatOptions): Promise<ChatResult> {
    if (messages.length > this.config.aiMaxMessages) {
      throw new ValidationError(
        `Too many messages. Maximum allowed is ${this.config.aiMaxMessages}.`
      );
    }

    const totalChars = messages.reduce((sum, m) => sum + m.content.length, 0);
    if (totalChars > this.config.aiMaxInputChars) {
      throw new ValidationError(
        `Input exceeds maximum allowed length of ${this.config.aiMaxInputChars} characters.`
      );
    }

    const model = options?.model ?? this.config.aiDefaultModel;
    this.assertApprovedModel(model);

    return this.provider.chat(messages, {
      model,
      temperature: options?.temperature ?? this.config.aiDefaultTemperature,
      maxTokens: options?.maxTokens ?? this.config.aiMaxOutputTokens
    });
  }

  async generateText(prompt: string, options?: GenerateOptions): Promise<ChatResult> {
    if (prompt.length > this.config.aiMaxInputChars) {
      throw new ValidationError(
        `Prompt exceeds maximum allowed length of ${this.config.aiMaxInputChars} characters.`
      );
    }

    const model = options?.model ?? this.config.aiDefaultModel;
    this.assertApprovedModel(model);

    return this.provider.generate(prompt, {
      model,
      temperature: options?.temperature ?? this.config.aiDefaultTemperature,
      maxTokens: options?.maxTokens ?? this.config.aiMaxOutputTokens
    });
  }

  private assertApprovedModel(model: string): void {
    if (!this.config.aiApprovedModels.includes(model)) {
      throw new ModelNotApprovedError(model);
    }
  }
}
