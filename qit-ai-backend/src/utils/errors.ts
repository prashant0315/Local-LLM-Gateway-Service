export type ErrorCode =
  | "VALIDATION_ERROR"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "PAYLOAD_TOO_LARGE"
  | "RATE_LIMITED"
  | "AI_PROVIDER_UNAVAILABLE"
  | "AI_PROVIDER_TIMEOUT"
  | "AI_MODEL_NOT_APPROVED"
  | "INTERNAL_ERROR";

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: ErrorCode;
  public readonly details?: unknown;

  constructor(
    statusCode: number,
    code: ErrorCode,
    message: string,
    details?: unknown
  ) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export class ValidationError extends AppError {
  constructor(message = "Invalid request", details?: unknown) {
    super(400, "VALIDATION_ERROR", message, details);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = "Missing or invalid API key") {
    super(401, "UNAUTHORIZED", message);
  }
}

export class ModelNotApprovedError extends AppError {
  constructor(model: string) {
    super(400, "AI_MODEL_NOT_APPROVED", `Model '${model}' is not in the approved allowlist.`);
  }
}

export class ProviderUnavailableError extends AppError {
  constructor(message = "The AI service is temporarily unavailable.") {
    super(503, "AI_PROVIDER_UNAVAILABLE", message);
  }
}

export class ProviderTimeoutError extends AppError {
  constructor(message = "The AI service timed out while processing the request.") {
    super(504, "AI_PROVIDER_TIMEOUT", message);
  }
}
