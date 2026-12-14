# QIT AI Backend

Local AI gateway service built with Node.js, TypeScript, and Express, using a provider-neutral `AIProvider` abstraction (initially backed by Ollama).

## Setup

1. Copy `.env.example` to `.env` and set `AI_API_KEY` and `ALLOWED_ORIGINS`.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run checks:
   ```bash
   npm run typecheck
   npm test
   npm run build
   ```
4. Start in development:
   ```bash
   npm run dev
   ```

## Endpoints

- `GET /api/v1/health` — Service health check (public).
- `GET /api/v1/ai/models` — List approved models (requires `x-api-key` or `Authorization: Bearer <key>`).
- `POST /api/v1/ai/chat` — Non-streaming chat completion (requires auth).
- `POST /api/v1/ai/generate` — Non-streaming text generation (requires auth).
