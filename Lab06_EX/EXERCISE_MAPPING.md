# EXERCISE_MAPPING.md — Lab 6

Paths are relative to `Lab06_EX/`. Tests sit next to the code (`*.test.ts`) or in `tests/` folders.

## Exercise 0.1 — Strict Types & Authentication Hygiene

Implementation:
- client/src/main.tsx (React 19 createRoot + StrictMode)
- client/src/exercises/exercise-0.1/ (Firebase modular auth service, AuthProvider/AuthContext, useAuth, Zod credential schemas, native dialog AuthDialog, AuthButton)

Verification:
- auth.schema.test.ts (credential and registration schemas)
- E2E: dialog opens, Escape closes, focus returns to "Sign in"; axe on the open dialog

## Exercise 0.2 — Native FormData & Delta Feed Sync

Implementation:
- client/src/exercises/exercise-0.2/utils/formData.utils.ts (native FormData, no manual boundary)
- client/src/exercises/exercise-0.2/hooks/usePusherDelta.ts (immutable updates, `_id` dedup, no full refetch, cleanup)
- client/src/exercises/exercise-0.2/components/ (PostStream with stable `post._id` keys, semantic PostCard buttons)
- server/src/exercises/exercise-0.2/feed.routes.ts

Verification:
- feed.utils.test.ts, formData.utils.test.ts
- E2E: mocked feed post renders exactly once

## Sprint 1 — Social Evidence Feed

Implementation:
- client/src/sprints/sprint-1/ (StoriesStrip, EvidenceUploadForm, typed StoryProps, evidence utils)
- client/src/exercises/exercise-0.2/FeedPage.tsx (integration with auth and usePusherDelta)

Verification:
- evidence.utils.test.ts
- E2E: feed heading, route navigation, responsive and axe checks

## Exercise 1.1 — Presigned Cloud Media Storage

Implementation:
- server/src/exercises/exercise-1.1/ (R2 config, 300-second signed pending keys, MediaUpload model, ownership/completion checks)
- client/src/exercises/exercise-1.1/ (media types, direct binary upload helper, Media page)

Verification:
- storage.service.test.ts, storage.utils.test.ts, mediaUpload.service.test.ts

## Exercise 1.2 — Secure Express Media APIs

Implementation:
- server/src/exercises/exercise-1.2/ (Express 5 async errors, requireAuth Bearer verification, Post model and indexes, POST /api/v2/media/sign, /media/complete, /posts, magic-byte validation, avatar upload)
- server/src/exercises/exercise-1.2/services/post.service.ts (idempotent post creation by `clientRequestId`)

Verification:
- tests/api.test.ts, tests/media.test.ts, tests/idempotency.test.ts

## Sprint 2 — Signed Direct Media Upload

Implementation:
- client/src/sprints/sprint-2/ (ImageUpload, useMediaUpload, uploadPipeline.service with fetch + XMLHttpRequest progress, upload lifecycle types)
- client/src/sprints/sprint-1/components/EvidenceUploadForm.tsx (progress, cancel, retry, idempotency key)

Verification:
- uploadPipeline.test.ts, idempotency.test.ts, feed.utils.test.ts (HTTP/Pusher dedup)

## Exercise 2.1 — Custom MCP Server

Implementation:
- mcp-server/src/exercise-2.1/server.ts
- mcp-server/src/exercise-2.1/schemas/
- mcp-server/src/exercise-2.1/security/
- mcp-server/src/exercise-2.1/tools/
- mcp-server/src/exercise-2.1/utils/
- mcp-server/src/index.ts

Registered tools:
- check_env_leaks
- audit_wcag_buttons

Transport:
- Local STDIO (no Streamable HTTP endpoint, so Origin validation does not apply yet)

Verification:
- Strict schema validation
- Structured MCP results
- Secret redaction
- Authorized workspace access
- Synthetic defect detection
- Runtime error handling
- MCP Inspector integration (manual)
- JSON-RPC protocol integrity

## Exercise 2.2 — ToolLoopAgent & Browser QA

Implementation:
- mcp-server/src/exercise-2.2/agent/
- mcp-server/src/exercise-2.2/clients/
- mcp-server/src/exercise-2.2/security/
- mcp-server/src/exercise-2.2/schemas/
- mcp-server/src/exercise-2.2/tools/
- mcp-server/src/exercise-2.2/runQA.ts

Capabilities:
- Bounded ToolLoopAgent
- Custom MCP developer audits
- Playwright accessibility snapshots
- Chrome DevTools browser inspection
- Human-approved source patches
- Prompt-injection boundaries
- Post-patch verification

Verification:
- Agent termination (mock model, exactly 20 steps)
- Tool registration and execution (real MCP servers)
- Approval and denial behavior (isolated fixture workspace)
- Restricted source access
- Browser performance inspection (LCP/CLS measured; INP needs a real interaction)
- Network, CORS and Console inspection
- Live Gemini run: pending API key

## Exercise 3.1 — AGENTS.md & CI Gates

Implementation:
- AGENTS.md (Lab 6) and ../AGENTS.md (repository root pointer)
- ../.github/workflows/lab6-ci.yml
- client/playwright.config.ts, client/vitest.config.ts, client/eslint.config.js, client/e2e/
- server/eslint.config.js, server/vitest.config.ts
- mcp-server/eslint.config.js, mcp-server/vitest.config.ts

Verification:
- TypeScript strict compilation
- ESLint (plus oxlint in client)
- Vitest
- Playwright E2E (feed, routes, keyboard, responsive 375/768/1440, axe WCAG A/AA, console)
- Production builds
- No tracked environment files
- GitHub Actions

## Exercise 3.2 — Career Readiness

Implementation:
- client/src/exercises/exercise-3.2/CareerPage.tsx
- client/src/exercises/exercise-3.2/Career.module.css

Skill areas:
1. Strict typing and runtime schemas
2. Modern component architecture
3. Backend engineering and security
4. CI/CD and observability
5. AI verification discipline
6. MCP and accessibility

## Sprint 3 — Developer QA

Implementation:
- mcp-server/src/exercise-2.1/
- mcp-server/src/exercise-2.2/
- client/src/exercises/exercise-2.2/QAAgentPage.tsx
- AI_FAILURE_AUDIT.md

Verification:
- Custom MCP tool registration
- Structured audit results
- Synthetic defect detection (tests/sprint3.test.ts)
- Browser accessibility snapshots
- Performance and network inspection
- Bounded agent execution
- Human-approved source modifications
- Zero unauthorized mutations
