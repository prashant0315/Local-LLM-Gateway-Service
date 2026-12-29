import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(5000),
  AI_PROVIDER: z.enum(["ollama"]).default("ollama"),
  AI_DEFAULT_MODEL: z.string().min(1).default("qwen3:4b-instruct"),
  AI_APPROVED_MODELS: z
    .string()
    .default("qwen3:4b-instruct")
    .transform((val) =>
      val
        .split(",")
        .map((m) => m.trim())
        .filter(Boolean)
    ),
  OLLAMA_BASE_URL: z.string().url().default("http://127.0.0.1:11434"),
  OLLAMA_REQUEST_TIMEOUT_MS: z.coerce.number().int().positive().default(120000),
  OLLAMA_KEEP_ALIVE: z
    .string()
    .trim()
    .min(1)
    .default("30m")
    .transform((val): string | number => (/^-?\d+$/.test(val) ? Number(val) : val)),
  AI_MAX_MESSAGES: z.coerce.number().int().positive().default(30),
  AI_MAX_INPUT_CHARS: z.coerce.number().int().positive().default(30000),
  AI_MAX_OUTPUT_TOKENS: z.coerce.number().int().positive().default(2048),
  AI_DEFAULT_TEMPERATURE: z.coerce.number().min(0).max(2).default(0.3),
  AI_API_KEY: z.string().min(1, "AI_API_KEY must be configured"),
  ALLOWED_ORIGINS: z
    .string()
    .default("")
    .transform((val) =>
      val
        .split(",")
        .map((o) => o.trim())
        .filter(Boolean)
    ),
  LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]).default("info")
});

export interface AppConfig {
  nodeEnv: "development" | "test" | "production";
  port: number;
  aiProvider: "ollama";
  aiDefaultModel: string;
  aiApprovedModels: string[];
  ollamaBaseUrl: string;
  ollamaRequestTimeoutMs: number;
  ollamaKeepAlive: string | number;
  aiMaxMessages: number;
  aiMaxInputChars: number;
  aiMaxOutputTokens: number;
  aiDefaultTemperature: number;
  aiApiKey: string;
  allowedOrigins: string[];
  logLevel: "debug" | "info" | "warn" | "error";
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const parsed = envSchema.safeParse(env);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((i) => `${i.path.join(".")}: ${i.message}`)
      .join("; ");
    throw new Error(`Invalid configuration: ${issues}`);
  }

  const data = parsed.data;
  return {
    nodeEnv: data.NODE_ENV,
    port: data.PORT,
    aiProvider: data.AI_PROVIDER,
    aiDefaultModel: data.AI_DEFAULT_MODEL,
    aiApprovedModels: data.AI_APPROVED_MODELS,
    ollamaBaseUrl: data.OLLAMA_BASE_URL,
    ollamaRequestTimeoutMs: data.OLLAMA_REQUEST_TIMEOUT_MS,
    ollamaKeepAlive: data.OLLAMA_KEEP_ALIVE,
    aiMaxMessages: data.AI_MAX_MESSAGES,
    aiMaxInputChars: data.AI_MAX_INPUT_CHARS,
    aiMaxOutputTokens: data.AI_MAX_OUTPUT_TOKENS,
    aiDefaultTemperature: data.AI_DEFAULT_TEMPERATURE,
    aiApiKey: data.AI_API_KEY,
    allowedOrigins: data.ALLOWED_ORIGINS,
    logLevel: data.LOG_LEVEL
  };
}
