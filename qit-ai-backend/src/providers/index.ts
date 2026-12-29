import { AppConfig } from "../config/index.js";
import { AIProvider } from "./AIProvider.js";
import { OllamaProvider } from "./OllamaProvider.js";

export function createAIProvider(config: AppConfig): AIProvider {
  switch (config.aiProvider) {
    case "ollama":
      return new OllamaProvider({
        baseUrl: config.ollamaBaseUrl,
        defaultModel: config.aiDefaultModel,
        defaultTemperature: config.aiDefaultTemperature,
        maxOutputTokens: config.aiMaxOutputTokens,
        timeoutMs: config.ollamaRequestTimeoutMs,
        keepAlive: config.ollamaKeepAlive
      });
    default:
      throw new Error(`Unsupported AI provider: ${String(config.aiProvider)}`);
  }
}
