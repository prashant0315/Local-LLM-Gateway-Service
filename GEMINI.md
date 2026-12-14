# QIT AI Platform --- IDE Agent Engineering Instructions

# Agent Instructions

Read this entire file before starting any task.


**Document type:** Repository-level engineering instructions\
**Project:** QIT AI Platform PoC\
**Initial runtime:** Ollama\
**Initial model:** Qwen3 4B (subject to hardware and license
verification)\
**Backend:** Node.js + TypeScript + Express\
**Frontend integration:** Existing React web application\
**Deployment target:** QIT-controlled local/on-premises infrastructure

------------------------------------------------------------------------

## 1. Purpose and authority

This document defines mandatory engineering, architecture, security,
testing, documentation, and delivery standards for any IDE coding agent
or developer working on this repository.

The agent must treat these instructions as project requirements. Follow
the existing repository conventions where they do not conflict with
these requirements. Do not make broad changes, introduce dependencies,
alter architecture, or modify existing web application behavior without
explaining the reason and obtaining approval when the change is
material.

The goal is to deliver a maintainable local AI service that can
initially use Ollama but can later replace Ollama with a QIT-owned
inference server without changing product-facing API contracts.

## 2. Project objectives

1.  Run an approved open-weight model locally on QIT-controlled
    hardware.
2.  Provide a QIT-owned backend API for AI capabilities.
3.  Keep the React web application isolated from inference-engine-specific APIs
    and data formats.
4.  Support model/provider configuration without source-code changes.
5.  Ensure normal inference works without internet access after approved
    software, model files, and dependencies have been installed.
6.  Follow secure SDLC practices and produce reproducible builds, tests,
    and deployment documentation.
7.  Keep the design extensible for additional inference providers and
    future custom model-serving infrastructure.

### Out of scope for the initial PoC

-   Training a foundation model from scratch.
-   Building a custom CUDA/inference engine.
-   Direct browser-to-Ollama communication.
-   Public internet exposure of inference endpoints.
-   Automatic execution of SAP transactions based solely on model
    output.
-   Adding RAG, OCR, speech, vision, agents, or fine-tuning before the
    basic chat flow is accepted, unless explicitly approved.

## 3. Non-negotiable architecture

The required request flow is:

``` text
Existing React web application
        |
        v
Existing web application Backend (if present)
        |
        v
QIT AI Backend / API Gateway
        |
        v
AI Provider Interface
        |
        v
Ollama Provider (initial implementation)
        |
        v
Ollama Runtime
        |
        v
Locally stored model
```

The frontend must never call Ollama directly. Product-facing clients
must call QIT-owned endpoints only.

### 3.1 Architectural boundaries

-   **Frontend:** UI state, conversation rendering, user interaction,
    and calls to the existing application backend.
-   **Existing web application backend:** Existing application authentication
    and server-to-server forwarding, if this is the established
    application pattern.
-   **QIT AI Backend:** API validation, authentication/authorization,
    rate limiting, request limits, provider selection, error
    normalization, observability, and AI service orchestration.
-   **Provider adapter:** Converts the provider-neutral QIT contract to
    the inference engine's native API.
-   **Inference runtime:** Executes model inference only. It is not the
    product API gateway.
-   **Model files:** Stored on controlled local storage and versioned in
    the model registry/documentation.

Do not bypass these boundaries for convenience.

## 4. Required engineering workflow

The agent must follow this workflow for every task:

1.  Inspect the repository and read its README, package manifests,
    configuration, existing tests, and coding conventions.
2.  Identify the exact files and components affected.
3.  Summarize the proposed change and implementation plan before making
    a broad or risky change.
4.  Confirm assumptions. Do not invent API contracts, environment
    variables, database schemas, credentials, or business rules.
5.  Implement the smallest cohesive change.
6.  Add or update automated tests.
7.  Run formatting, linting, type checking, unit tests, integration
    tests, and build checks that are available.
8.  Review the diff for unrelated changes, secrets, debug code, and
    regressions.
9.  Update documentation and `.env.example` when behavior or
    configuration changes.
10. Report files changed, commands executed, results, known limitations,
    and manual verification still required.

Do not claim a command or test passed unless it was actually run and its
result was checked.

## 5. Repository discovery and change safety

Before editing:

-   Inspect the current directory structure and Git status.
-   Identify the package manager from the existing lockfile; do not
    switch package managers.
-   Inspect TypeScript configuration and module conventions.
-   Inspect existing API routing, middleware, logging, error handling,
    and test frameworks.
-   Inspect the web application's current message model, conversation
    persistence, authentication, and API service layer.
-   Preserve existing conventions unless there is a documented reason to
    change them.

Never:

-   Overwrite user changes or discard uncommitted work.
-   Run destructive Git commands such as `reset --hard`, `clean -fd`, or
    force-push.
-   Delete or rewrite database data as part of setup.
-   Modify production configuration without approval.
-   Commit `.env`, API keys, certificates, private keys, customer data,
    or model files.
-   Make large unrelated refactors while implementing a feature.

If a requested change conflicts with the existing architecture or would
cause a breaking change, stop and explain the conflict before
proceeding.

## 6. Code quality standards

### 6.1 TypeScript

-   Use TypeScript strict mode where feasible.
-   Avoid `any`; use explicit types, generics, `unknown`, and runtime
    validation.
-   Define shared request, response, provider, and domain types in
    appropriate modules.
-   Keep business logic out of route handlers.
-   Keep provider-specific types out of product-facing API contracts.
-   Use `async`/`await` and handle rejected promises.
-   Do not suppress compiler errors with `@ts-ignore` or broad casts
    unless justified and documented.
-   Avoid duplicated logic; extract reusable functions when there is a
    clear shared responsibility.

### 6.2 Project structure

Use a modular structure similar to the following, adapting to the
repository's existing conventions:

``` text
src/
  config/
  controllers/
  middleware/
  providers/
    AIProvider.ts
    OllamaProvider.ts
  routes/
  services/
  schemas/
  types/
  utils/
  app.ts
  server.ts

tests/
  unit/
  integration/

docs/
  architecture/
  api/
  deployment/
  testing/
```

Keep application creation separate from process startup so the Express
app can be imported and tested without opening a network port.

### 6.3 Naming and maintainability

-   Use descriptive names that express intent.
-   Use consistent file naming based on repository conventions.
-   Keep functions focused and reasonably small.
-   Avoid hidden side effects and global mutable state.
-   Keep configuration centralized.
-   Add comments for non-obvious decisions, not for self-explanatory
    code.
-   Add JSDoc to public interfaces or complex functions where it
    improves maintainability.

## 7. Provider abstraction requirements

The provider abstraction is a critical architectural requirement.

Create a provider-neutral interface for supported operations. The
initial scope may include chat completion only.

Example conceptual contract:

``` ts
export type AIMessageRole = "system" | "user" | "assistant";

export interface AIMessage {
  role: AIMessageRole;
  content: string;
}

export interface ChatOptions {
  model?: string;
  temperature?: number;
  maxTokens?: number;
}

export interface ChatResult {
  content: string;
  model?: string;
  usage?: {
    inputTokens?: number;
    outputTokens?: number;
  };
  finishReason?: string;
}

export interface AIProvider {
  chat(
    messages: AIMessage[],
    options?: ChatOptions
  ): Promise<ChatResult>;
}
```

This is an example, not permission to ignore the existing repository's
established types.

Requirements:

-   The service layer depends on the interface, not on the Ollama SDK.
-   Only the Ollama adapter imports or understands Ollama-specific
    request/response types.
-   Provider selection is configuration-driven and validated at startup.
-   Unknown provider names must fail clearly during startup.
-   Do not silently fall back to a cloud provider.
-   Do not implement automatic provider fallback unless explicitly
    approved.
-   Normalize provider errors into QIT-owned error categories.
-   Keep model names configurable and validate them against an approved
    model allowlist.
-   Add provider contract tests so a future provider must satisfy the
    same behavior.

The future custom inference server should be implementable as another
adapter without changing controllers, product APIs, or frontend code.

## 8. API design standards

Use versioned REST endpoints. The initial minimum set is:

  --------------------------------------------------------------------------
  Method                  Endpoint                   Purpose
  ----------------------- -------------------------- -----------------------
  GET                     `/api/v1/health`           QIT AI service health

  GET                     `/api/v1/ai/models`        List approved models
                                                     and capabilities

  POST                    `/api/v1/ai/chat`          Non-streaming chat

  POST                    `/api/v1/ai/chat/stream`   Streaming chat, after
                                                     non-streaming
                                                     acceptance
  --------------------------------------------------------------------------

Do not expose the inference runtime's native API as the QIT product
contract.

### 8.1 Request validation

-   Validate all incoming requests at runtime using the project's
    selected schema library (Zod is acceptable).
-   Reject missing, malformed, oversized, or unsupported fields.
-   Restrict message roles to supported values.
-   Enforce maximum message count, message length, request body size,
    context size, and output token limits.
-   Validate temperature and other generation parameters against
    documented ranges.
-   Do not accept arbitrary provider URLs or arbitrary model filesystem
    paths from callers.
-   Do not let clients select unapproved models.

### 8.2 Response format

Use a consistent response envelope. Example:

``` json
{
  "success": true,
  "data": {
    "content": "Model response"
  },
  "requestId": "server-generated-request-id"
}
```

Use a consistent error envelope:

``` json
{
  "success": false,
  "error": {
    "code": "AI_PROVIDER_UNAVAILABLE",
    "message": "The AI service is temporarily unavailable."
  },
  "requestId": "server-generated-request-id"
}
```

Do not expose stack traces, internal hostnames, filesystem paths,
secrets, raw provider errors, or infrastructure details to clients.

### 8.3 HTTP status codes

Use appropriate status codes, including:

-   `200` for successful requests.
-   `400` for invalid input.
-   `401` for missing or invalid authentication.
-   `403` for insufficient permission.
-   `404` for unknown resources.
-   `413` for oversized payloads.
-   `429` for rate limits.
-   `502` or `503` for provider/inference unavailability, as
    appropriate.
-   `504` for upstream inference timeout.
-   `500` only for unexpected internal failures.

### 8.4 API documentation

-   Maintain an OpenAPI specification for public QIT AI endpoints.
-   Document authentication, request/response schemas, limits, status
    codes, and examples.
-   Keep Postman collections synchronized with the API contract.
-   Update documentation whenever an endpoint changes.

## 9. Security requirements --- mandatory

Security must be implemented before connecting the service to a shared
network or product environment.

### 9.1 Authentication and authorization

-   Protect all non-public AI endpoints.
-   Use server-to-server credentials; never embed service secrets in
    browser bundles.
-   Use separate credentials or client identities for each QIT
    product/environment.
-   Store secrets in environment variables or an approved secret store.
-   Support key rotation and revocation.
-   Apply authorization and rate limits per product/client.
-   Do not rely on CORS as an authentication or authorization mechanism.

For the PoC, a securely generated API key may be used for
server-to-server authentication. Use a constant-time comparison where
appropriate, store only a secure hash of long-lived API keys when
implementing a key registry, and never log the key.

### 9.2 Network isolation

-   Bind Ollama to loopback when it runs on the same host as QIT AI
    Backend.
-   If Ollama runs on a separate internal host, bind it only to a
    protected internal interface.
-   Restrict inference ports with host firewall rules and network ACLs.
-   Do not expose Ollama's port `11434` to public networks.
-   Expose only the authenticated QIT AI API to approved application
    servers.
-   Do not configure a cloud AI fallback.
-   Verify offline behavior after all approved artifacts and
    dependencies have been staged.

### 9.3 Input and output safety

-   Treat user prompts and retrieved documents as untrusted input.
-   Do not interpret model output as trusted instructions.
-   Do not execute generated code, shell commands, SQL, or SAP
    operations automatically.
-   Validate structured model output against a strict schema before
    using it.
-   Keep business authorization and validation in deterministic
    application code.
-   Do not allow the model to override system security policies or user
    permissions.

### 9.4 Logging and privacy

-   Generate a request ID for every request.
-   Log timestamps, client identity, route, model identifier, latency,
    status, and token metrics when available.
-   Do not log API keys, passwords, access tokens, or private
    credentials.
-   Avoid storing full prompts and responses by default.
-   If prompt/response retention is required for debugging, obtain
    approval, define retention, restrict access, and redact sensitive
    data.
-   Never use customer data for model training or fine-tuning without
    explicit authorization.

### 9.5 Dependency security

-   Use maintained, approved dependencies.
-   Commit the package lockfile.
-   Review new packages before adding them.
-   Run dependency vulnerability checks where tooling is available.
-   Avoid unnecessary packages and duplicated libraries.
-   Pin production dependencies through the lockfile and use
    reproducible installation.
-   Record software versions and installation sources for offline
    deployment.

## 10. Configuration and environment management

All environment-specific settings must be externalized.

Maintain `.env.example` with placeholders only. Never commit real `.env`
files.

Suggested configuration keys:

``` env
NODE_ENV=development
PORT=5000

AI_PROVIDER=ollama
AI_DEFAULT_MODEL=qwen3:4b

OLLAMA_BASE_URL=http://127.0.0.1:11434
OLLAMA_REQUEST_TIMEOUT_MS=120000

AI_MAX_MESSAGES=30
AI_MAX_INPUT_CHARS=30000
AI_MAX_OUTPUT_TOKENS=2048
AI_DEFAULT_TEMPERATURE=0.3

AI_API_KEY=
ALLOWED_ORIGINS=
LOG_LEVEL=info
```

These are initial examples. Validate all required configuration at
startup. Do not silently substitute insecure defaults in production.

Separate development, UAT, and production configuration. Never commit
environment-specific secrets.

## 11. Error handling and resilience

-   Use centralized Express error-handling middleware.
-   Use typed application errors or a consistent error taxonomy.
-   Catch provider timeouts, connection failures, unavailable models,
    malformed provider responses, and cancellation.
-   Apply configurable upstream timeouts.
-   Prevent unhandled promise rejections.
-   Return safe, consistent client errors.
-   Include request IDs in logs and error responses.
-   Do not retry non-idempotent operations blindly.
-   Use bounded retries only for appropriate transient failures, with
    backoff and a maximum attempt count.
-   Do not create infinite retry loops.
-   Ensure a provider outage does not crash the API process.
-   Provide graceful shutdown and stop accepting new requests during
    termination.

## 12. Streaming requirements

Streaming is a later milestone and must not delay acceptance of the
basic chat API.

When implemented:

-   Use a documented SSE event contract.
-   Send appropriate `Content-Type`, cache, and connection headers.
-   Stream only normalized QIT events, not raw Ollama chunks.
-   Handle client disconnects and abort upstream inference.
-   Send a terminal completion or error event.
-   Avoid buffering the complete response in memory.
-   Test proxies and hosting infrastructure for streaming compatibility.
-   Document that browser clients should connect through the
    authenticated application backend.

## 13. Frontend integration standards

-   Preserve the existing web application UI, routing, authentication, and
    conversation persistence.
-   Follow the existing state management and component conventions.
-   Keep API calls in a service/API layer, not scattered across
    components.
-   Do not store internal QIT AI API secrets in React environment
    variables.
-   Do not call Ollama from the browser.
-   Handle loading, empty, error, retry, cancellation, and
    network-disconnected states.
-   Prevent duplicate submissions while a request is in progress, unless
    the UX intentionally supports parallel requests.
-   Preserve conversation IDs and existing message schema.
-   Send only the relevant conversation context; do not send unlimited
    history.
-   Add context-window management before long conversations can exceed
    model limits.
-   Render model output safely. Do not render untrusted HTML directly.
-   Make accessibility and keyboard behavior consistent with the
    existing web application.

## 14. Database and persistence standards

Do not introduce a new database unless a real requirement exists and the
project lead approves it.

For the PoC:

-   Reuse existing conversation persistence if suitable.
-   Keep model/runtime state out of the business database unless needed.
-   Do not store full prompts/responses by default.
-   If new tables are required, provide reviewed migrations.
-   Migrations must be repeatable or safely guarded and must include
    rollback guidance where feasible.
-   Never alter or delete existing production records during
    development.
-   Do not store model binaries in the application database.

## 15. Testing strategy

Automated tests are required for all new business logic and API
behavior.

### 15.1 Unit tests

At minimum, test:

-   Request schema validation.
-   Provider selection.
-   Model allowlist validation.
-   Provider adapter request mapping.
-   Provider response normalization.
-   Error mapping.
-   Configuration validation.
-   Authentication middleware.
-   Rate limiting behavior.
-   Conversation history construction and limits.

Mock the provider in unit tests. Unit tests must not require a running
Ollama instance.

### 15.2 Provider contract tests

Test that the provider implementation satisfies the common interface:

-   Valid chat request.
-   System/user/assistant message mapping.
-   Model selection.
-   Generation option mapping.
-   Response normalization.
-   Timeout handling.
-   Provider unavailable handling.
-   Invalid or unexpected provider response handling.

### 15.3 Integration tests

Use a dedicated test environment. Verify:

-   QIT AI API to Ollama connectivity.
-   Valid and invalid requests.
-   Model missing/unavailable behavior.
-   Authentication and authorization.
-   Request size and rate limits.
-   Timeout and cancellation behavior.
-   Correct response envelope.
-   No provider-specific response leakage.

Do not run destructive tests against production.

### 15.4 Frontend tests

Verify:

-   User message submission.
-   Assistant response display.
-   Loading indicator.
-   Error state.
-   Retry behavior.
-   Conversation history.
-   Long response rendering.
-   Safe rendering of model output.
-   Cancellation if supported.

### 15.5 Performance tests

Record, rather than guess:

-   Model cold-start/load time.
-   Time to first token.
-   Total response latency.
-   Generated tokens per second.
-   CPU, RAM, GPU, and VRAM utilization.
-   Concurrent request behavior.
-   Error rate under load.

Test at controlled concurrency levels such as 1, 2, 5, and 10 users,
subject to hardware capacity. Do not treat those levels as guaranteed
supported capacity.

## 16. Quality gates and definition of done

A task is not complete until applicable checks pass.

### Required checks

-   Formatting.
-   Linting.
-   Type checking.
-   Unit tests.
-   Integration tests where applicable.
-   Production build.
-   Dependency/security checks where available.
-   Manual smoke test.
-   Diff review.
-   Documentation update.

Use the repository's existing scripts. If scripts are missing, propose
and add suitable scripts rather than claiming checks were performed.

### Definition of done

-   Requirements are met.
-   Code follows existing architecture and these standards.
-   No secrets or sensitive files are committed.
-   Validation and error handling are present.
-   Tests are added or updated and pass.
-   API documentation is updated.
-   `.env.example` is updated if configuration changed.
-   No unrelated changes are included.
-   Build and lint/type checks pass.
-   Deployment and rollback notes are available.
-   Remaining limitations are explicitly documented.

## 17. CI/CD and release standards

Set up or maintain automated CI where the repository supports it.

A typical pipeline should:

1.  Check out source.
2.  Install dependencies reproducibly using the lockfile.
3.  Run formatting check.
4.  Run lint.
5.  Run type checking.
6.  Run unit tests.
7.  Run integration tests that are suitable for CI.
8.  Run production build.
9.  Run dependency/security checks.
10. Publish a build artifact only after successful checks.

For offline/air-gapped deployment, prepare a controlled artifact bundle
containing:

-   Application build or source release.
-   Exact runtime version requirements.
-   Lockfiles and dependency artifacts as appropriate.
-   Model files and checksums.
-   Model cards and license texts.
-   Deployment configuration.
-   Database migrations, if any.
-   Installation, verification, and rollback instructions.

Do not make production deployment depend on downloading packages or
models at runtime.

Use tagged releases and a documented versioning approach. Do not deploy
unreviewed work directly to production.

## 18. Deployment standards

For the PoC, document the exact operating system and deployment method
used.

Requirements:

-   Run services under a dedicated least-privilege service account.
-   Use a process supervisor or approved service manager.
-   Configure automatic restart only with appropriate failure limits.
-   Keep logs rotated and access-controlled.
-   Configure health checks.
-   Document ports and firewall rules.
-   Store models outside the application source directory.
-   Keep model files read-only to the runtime process where possible.
-   Document startup, shutdown, upgrade, rollback, and backup
    procedures.
-   Verify the service after reboot.
-   Verify normal inference while internet connectivity is disabled.

Do not assume Docker is mandatory. Use containers if they fit the
hardware, GPU driver, and deployment environment and are approved.

## 19. Model licensing and provenance

Before downloading or deploying any model:

-   Identify the exact model repository and model revision.
-   Read the license associated with that exact model/variant.
-   Confirm commercial use, modification, redistribution, and
    attribution requirements.
-   Check for acceptable-use restrictions or additional terms.
-   Save the license text and model card internally.
-   Record source URL, revision/commit, download date, file checksums,
    quantization, and model size.
-   Do not label a model "license-free" merely because it is
    downloadable without payment.
-   Do not use a model with unclear rights in production until reviewed
    and approved.

Prefer permissively licensed models, but verify the exact variant and
its files. The license of a model family must not be assumed to cover
every derivative or quantization.

## 20. Offline operation requirements

The target runtime environment must not require internet access for
normal inference.

Before offline acceptance:

1.  Stage approved installers, packages, dependencies, model files,
    license documents, and checksums.
2.  Install and verify the system.
3.  Record exact software and model versions.
4.  Disable or block outbound internet access for the AI runtime host.
5.  Keep only required internal network access.
6.  Restart the runtime and QIT AI Backend.
7.  Test chat through the QIT API and existing web application.
8.  Inspect network/firewall logs for unexpected outbound connections.
9.  Confirm no cloud model, cloud endpoint, or automatic model pull is
    used.
10. Document any remaining external dependency used only for controlled
    maintenance.

Do not claim an air-gapped deployment unless the network isolation has
actually been verified.

## 21. Observability and operations

Provide structured logs and basic operational metrics.

Minimum metrics:

-   Request count.
-   Successful and failed request count.
-   Latency.
-   Provider connection failures.
-   Timeout count.
-   Model identifier.
-   Token usage where supplied by the provider.
-   Active/queued requests if available.
-   CPU, RAM, GPU, and VRAM usage at host level.

Do not expose sensitive prompts or credentials through dashboards.

Provide separate health concepts:

-   **Liveness:** Is the QIT AI API process running?
-   **Readiness:** Can it accept requests and reach the configured
    provider?
-   **Model availability:** Is the configured model present and usable?

A health endpoint must not reveal internal secrets or sensitive
infrastructure details.

## 22. Performance and resource protection

-   Set request and response limits.
-   Set bounded provider timeouts.
-   Limit concurrent inference requests based on measured hardware
    capacity.
-   Avoid unbounded in-memory queues.
-   Implement backpressure or return a clear overload response.
-   Avoid loading duplicate copies of the same model unnecessarily.
-   Measure cold and warm inference performance separately.
-   Do not increase context size without measuring memory impact.
-   Do not claim support for a user count without load-test evidence.

## 23. SAP and business-system integration guardrails

Future integrations may connect QIT AI to SAP Business One and QIT
products.

For those integrations:

-   AI may explain, summarize, classify, extract, and recommend.
-   Deterministic backend services must enforce business rules.
-   User identity and SAP permissions must be checked by trusted backend
    code.
-   Model output must never be treated as authorization.
-   Do not allow direct model-generated SQL execution.
-   Do not allow the model to post, cancel, delete, or modify SAP
    documents without an explicitly designed and authorized workflow.
-   Require human confirmation for material business actions unless a
    separately approved automation design defines safe controls.
-   Validate all SAP payloads against application rules and SAP
    responses.

## 24. Documentation requirements

Maintain these documents in the repository:

``` text
docs/
  README.md
  architecture/
    system-overview.md
    provider-abstraction.md
    data-flow.md
  api/
    openapi.yaml
    api-usage.md
    error-codes.md
  deployment/
    hardware-requirements.md
    installation.md
    configuration.md
    offline-deployment.md
    backup-and-restore.md
    rollback.md
  models/
    model-registry.md
    model-licenses/
  testing/
    test-strategy.md
    test-results.md
    performance-benchmarks.md
  operations/
    monitoring.md
    troubleshooting.md
    incident-runbook.md
```

Update only documents relevant to the change, but keep all existing
documentation accurate.

## 25. Required implementation milestones

### Milestone 1 --- Repository and hardware assessment

-   Inspect the existing web application and backend.
-   Record hardware and OS details.
-   Identify existing authentication and persistence.
-   Propose integration points.
-   Submit an architecture note.

**Exit criteria:** Project lead approves the implementation plan.

### Milestone 2 --- Local model runtime

-   Install Ollama.
-   Download the approved model.
-   Test CLI and local API.
-   Record model license and provenance.
-   Verify basic offline inference.

**Exit criteria:** Model responds locally and the test evidence is
recorded.

### Milestone 3 --- QIT AI Backend

-   Create backend structure.
-   Implement provider interface.
-   Implement Ollama adapter.
-   Implement configuration validation.
-   Implement chat endpoint.
-   Implement authentication, request validation, error handling, and
    logs.
-   Add tests and API documentation.

**Exit criteria:** QIT API can complete a chat request through the
provider abstraction.

### Milestone 4 --- web application integration

-   Integrate through the existing backend or approved server-to-server
    route.
-   Preserve existing conversation persistence.
-   Add loading and error states.
-   Verify context/history behavior.
-   Keep credentials server-side.

**Exit criteria:** Existing web application uses the local model through QIT AI
API.

### Milestone 5 --- Streaming and operational readiness

-   Implement SSE if approved.
-   Add cancellation and disconnect handling.
-   Benchmark concurrency and latency.
-   Complete offline verification.
-   Prepare deployment and rollback documentation.

**Exit criteria:** Project lead accepts the PoC based on test evidence.

## 26. Agent response format

At the end of each task, report:

``` text
TASK:
[What was requested]

REPOSITORY FINDINGS:
[Relevant existing architecture and conventions]

IMPLEMENTATION:
[What changed and why]

FILES CREATED:
[List]

FILES MODIFIED:
[List]

TESTS EXECUTED:
[Exact commands and actual results]

BUILD / LINT / TYPE CHECK:
[Exact commands and actual results]

SECURITY CONSIDERATIONS:
[Relevant findings]

DOCUMENTATION:
[Documents updated]

KNOWN LIMITATIONS:
[Anything incomplete or unverified]

NEXT STEP:
[Single recommended next action]
```

If a test could not be run, state why. Never fabricate test results,
benchmark values, API responses, or deployment success.

## 27. Final instruction to the IDE agent

Work incrementally and prioritize correctness, security,
maintainability, and reproducibility over speed.

Do not implement all future AI capabilities in the initial PoC. First
deliver a secure, tested, documented local chat service integrated with
one existing QIT web application.

The most important architectural requirement is provider independence:

**QIT products must depend on QIT AI APIs, not on Ollama.**

Ollama is the initial implementation detail. A future QIT-owned
inference engine must be replaceable behind the same provider interface
and product-facing API contract.
