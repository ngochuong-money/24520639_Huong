# Homework and Capstone Requirement Mapping

Status values: VERIFIED (implementation plus actual local evidence), PARTIAL (local evidence exists; live provider or manual verification is still open), BLOCKED (an external dependency prevents completion), NOT VERIFIED, N/A. Live Defense is excluded. Actual results and blockers are in docs/verification.md.

Final local run on 2026-12-24: typecheck, ESLint, 184/184 unit tests, production build and 65/65 Chromium E2E passed. Integration (33/33) and Firebase emulator E2E (8/8) results are recorded in docs/verification.md. Production deployment (manual, 2026-12-24): web https://s3t-pulse-24520639.vercel.app, API https://s3t-pulse-24520639-api.onrender.com/api/v2/health. See README.md for what was verified.

## Homework requirements

| Requirement | Implementation area | Verification evidence | Status |
| --- | --- | --- | --- |
| Homework 1 — Media and evidence feed | apps/api/src/services/media.service.ts, media-security.ts, routes/media.routes.ts; web feed and stories features | tests/unit/media-api.test.ts, media-security.test.ts, feed-reducer.test.ts | PARTIAL (live R2 upload unverified) |
| Homework 2 — Agentic interfaces | apps/web WebMCP tools and consent; packages/mcp-audit | tests/unit/webmcp-*.test.ts, tests/integration/webmcp-api.test.ts, mcp-server.test.ts, tests/e2e/webmcp.spec.ts | VERIFIED (local) |
| Homework 3 — Football crisis and governance | football domain in packages/shared and apps/api; repository-root .github/workflows | tests/unit/football-streak.test.ts, football-api.test.ts, tests/integration/football.test.ts, tests/e2e/football.spec.ts | PARTIAL (GitHub Actions run unverified) |
| Homework 4 — Secure media and realtime | Signed upload, magic bytes, Change Streams, Pusher | media tests above, feed-reducer.test.ts, optimistic-feed.test.ts | PARTIAL (live Pusher/R2 unverified) |
| Homework 5 — Developer QA agents | packages/mcp-audit server, ToolLoopAgent CLI, approval store | tests/unit/qa-agent.test.ts, agent-config.test.ts, tool-policy.test.ts, mcp-security.test.ts, tests/integration/qa-workflow.test.ts | VERIFIED (local; live Gemini unverified) |
| Homework 6 — Resilience and observability | apps/web/src/config/sentry.ts, AppErrorBoundary.tsx, ci.yml, deploy.yml | tests/unit/sentry-privacy.test.ts, readiness.test.ts, tests/e2e/sentry-boundary.spec.ts, matchday.spec.ts | PARTIAL (real Sentry ingestion unverified) |

## Bonus requirements

| Requirement | Implementation area | Verification evidence | Status |
| --- | --- | --- | --- |
| A1 — Optimistic UI and offline resilience | useOptimistic feed, IndexedDB queue, idempotent API | tests/unit/optimistic-feed.test.ts, idempotency.test.ts, tests/integration/idempotency.test.ts, emulator offline replay | VERIFIED (local) |
| A2 — Polyglot persistence and RBAC | apps/api Prisma schema/migrations, MongoDB models, audit log | tests/unit/auth-rbac.test.ts, tests/integration/identity-database.test.ts, database-security.test.ts | VERIFIED (local) |
| A3 — Remote MCP and PR reviewer | packages/mcp-audit HTTP transport, pr-preview.yml, pr-review.yml | tests/unit/remote-mcp.test.ts, tests/integration/remote-mcp-http.test.ts | PARTIAL (actual PR review not run) |
| A4 — Security and performance | security.middleware.ts, rate-limit.middleware.ts, public/_headers, useBatchedStream.ts | tests/unit/security-headers.test.ts, media-security.test.ts, tests/e2e/accessibility.spec.ts, performance.spec.ts | PARTIAL (npm audit fails on Mongoose 8 chain) |

## Capstone Track A

| Requirement | Implementation area | Verification evidence | Status |
| --- | --- | --- | --- |
| Integrated frontend | apps/web shared layout, both storylines | tests/e2e/navigation.spec.ts, responsive.spec.ts | VERIFIED (local) |
| Civic evidence hub | Feed, stories, reels, dossiers | tests/unit/civic-contracts.test.ts, E2E navigation | VERIFIED (local) |
| Community petition | Atomic petition updates | tests/integration/petition.test.ts | PARTIAL (live realtime unverified) |
| Football crisis tracker | Streak and standings rules | football-streak.test.ts, tests/integration/football.test.ts | VERIFIED (local) |
| Shared authentication | Firebase identity and RBAC | firebase-token.test.ts, auth-rbac.test.ts, tests/auth-e2e | VERIFIED (emulator) |
| Dual-agent system | Browser WebMCP and developer MCP | WebMCP and MCP tests above | VERIFIED (local) |
| Production governance | CI/CD, PR reviewer, Sentry | Workflow files only; no actual runs | BLOCKED (no provider credentials) |

## Global quality requirements

| Requirement | Evidence | Status |
| --- | --- | --- |
| TypeScript Strict Mode | npm.cmd run typecheck exit 0 | VERIFIED |
| Zod runtime validation | Contract and API tests | VERIFIED |
| WCAG 2.2 AA | axe E2E in both themes; manual screen-reader check open | PARTIAL |
| Lighthouse Accessibility 100/100 | Local production overview report | VERIFIED (local) |
| Lighthouse Best Practices 100/100 | Local production overview report | VERIFIED (local) |
| Responsive 375/768/1440 px | tests/e2e/responsive.spec.ts | VERIFIED |
| Zero horizontal overflow | tests/e2e/responsive.spec.ts | VERIFIED |
| W3C Nu validation | 15 rendered pages, zero errors | VERIFIED (local) |
| Clean browser console | No page exceptions locally; production console open | PARTIAL |
| Production deployment | Vercel web + Render API live; /health and /ready 200, CORS and headers checked | VERIFIED (endpoints); browser flows manual |
| Repository integrity | Gitleaks zero findings; npm audit still fails | PARTIAL |
| Genuine AI failure documentation | AI_FAILURE_AUDIT.md (13 recorded entries) | VERIFIED |

## Task 1 implementation and verification

| Requirement | Implementation | Verification |
| --- | --- | --- |
| React 19 and routing | apps/web/src/main.tsx, App.tsx, layouts and pages | Playwright foundation, 404 and keyboard cases |
| TypeScript Strict Mode | tsconfig.base.json and workspace configs | npm.cmd run typecheck |
| Shared Zod health schema | packages/shared/src/schemas/health.schema.ts | tests/unit/health-schema.test.ts |
| Express health API | apps/api/src/app.ts and routes/health.routes.ts | tests/unit/health-api.test.ts |
| Mongoose infrastructure | apps/api/src/config/database.ts | Typecheck and build, real database connection pending credentials |
| MCP foundation | packages/mcp-audit/src | tests/unit/agent-config.test.ts, typecheck and build |
| Environment isolation | apps/api/.env.example, apps/web/.env.example and .gitignore | git check-ignore and staged-file inspection |
| API contract | docs/contracts/health-api.md | Shared schema and API tests |
| Browser behavior | tests/e2e/foundation.spec.ts | Real local API connectivity, 375/768/1440px overflow and console checks |
| Governance | AGENTS.md and AI_FAILURE_AUDIT.md | Source review |

## Previous lab inspection and reuse

Paths below are relative to Lab06_HW. Inspection establishes compatibility candidates for the listed future tasks.

| Lab | Source inspected | Reuse or planned integration |
| --- | --- | --- |
| Lab 1 | ../Lab_01/Ex_1/index.html | Semantic landmarks and skip-link pattern adapted in RootLayout.tsx. Further layout work in Task 2. |
| Lab 2 | ../Lab_02/Ex1/index.html and test-runner.js | React component exercise inspected. Component accessibility patterns will be evaluated per component in Task 2. |
| Lab 3 | ../Lab_03_HW/lab3/src/homeworks/SituationshipAnalyzer/situationshipReducer.js | Pure reducer and input validation patterns are candidates for Task 2 state architecture. |
| Lab 4 | ../Lab_04_EX/src/AppNav.jsx and App.jsx | NavLink navigation pattern adapted in RootLayout.tsx. Additional route and REST integration in Tasks 2–3. |
| Lab 5 | ../Lab05_EX/src/lib/firebase.js, context/AuthProvider.jsx and context/appReducer.js | Modular Firebase initialization, auth cleanup and pure reducer patterns are candidates for Tasks 2–3. |
| Lab 6 | ../Lab06_EX/client/src/main.tsx and exercises/exercise-0.2/hooks/usePusherDelta.ts | Guarded createRoot initialization adapted in main.tsx. Pusher delta cleanup is a candidate for Task 5. |
| Lab 6 | ../Lab06_EX/server/src/exercises/exercise-1.2/middleware/errorHandler.ts | headersSent delegation and sanitized error response pattern adapted in Task 1 middleware. Media-specific branches deferred to Task 4. |
| Lab 6 | ../Lab06_EX/client/src/exercises/exercise-0.1/services/firebase.ts and server/src/exercises/exercise-1.2/config/firebase.config.ts | Zod environment validation and modular auth are candidates for Task 3. |

Only the identified foundation patterns have been adapted in Task 1. Firebase, Pusher, signed upload, PostgreSQL, runtime MCP and QA agent behavior require implementation and provider verification in subsequent tasks.

## Task 1 verification results

Verified locally on 2026-12-17 with Node 24.21.0 and npm 11.19.0.

- Contract commit bbb94b0 precedes the backend handler implementation.
- Before implementation, Vitest reported the expected missing apps/api/src/app.js import. The three health-schema tests passed.
- npm.cmd run verify completed with exit code 0 after implementation. Strict compilation, ESLint, all 10 Vitest tests, builds for all four workspaces and all 7 Chromium E2E tests passed.
- E2E exercised the real local API through Vite's proxy, keyboard skip navigation, unknown-route recovery, overflow at 375px/768px/1440px and browser application console checks.
- The initial sandbox run prevented tsx from reading the Windows account through uv_os_get_passwd. The successful complete run used an approved execution outside the sandbox. This environment failure is excluded from the AI failure log.
- Compiled production startup with empty MONGODB_URI exited with code 1 and a sanitized error as required.
- git check-ignore confirmed both local .env files are ignored and both .env.example files remain eligible for tracking.
- Source inspection found no prohibited legacy runtime APIs or browser form-data imports. form-data appears only through Supertest tooling.
- npm audit was reviewed and still reports two critical dependency entries through Mongoose 8.24.15 and MongoDB driver 6.20.0. Security remediation and production deployment remain pending. See README.md for advisories and the required-major constraint.
- Real MongoDB/PostgreSQL and external provider connections were not exercised. The database scope for Task 1 is connection infrastructure.
- Screenshot evidence is captured by the student after implementation.

## Task 2 - Shared UI, Routing & State Architecture

Paths in the implementation column are relative to apps/web/src unless indicated otherwise.

| Requirement | Implementation | Verification |
| --- | --- | --- |
| Shared shell, desktop navigation and mobile drawer | layouts/RootLayout.tsx, components/navigation/Navigation.tsx | navigation.spec.ts, responsive.spec.ts |
| Both storylines, direct URLs, history and active links | App.tsx, components/navigation/navigation.config.ts | navigation.spec.ts |
| Validated /dossier/:id and accessible 404 | utils/route-validation.ts, features/justice/pages/DossierDetailPage.tsx, pages/NotFoundPage.tsx | route-validation.test.ts, navigation.spec.ts, foundation.spec.ts |
| Split Context and immutable reducer | contexts/ui.context.ts, ui.reducer.ts, hooks/useUI.ts | ui-reducer.test.ts |
| Persistent theme, storage fallback and derived state | contexts/UIProvider.tsx, pages/HomePage.tsx | preferences.spec.ts, foundation.spec.ts |
| Shared tokens and CSS Modules | styles/tokens.css, styles/global.css, component .module.css files | theme-contrast.test.ts, accessibility.spec.ts |
| Button, Card, PageHeader and honest feature placeholders | components/ui, features/justice/pages, features/football/pages | navigation.spec.ts, feedback.spec.ts |
| Native dialog, form labels, Zod validation, focus return | components/ui/Dialog.tsx, components/navigation/PreferencesDialog.tsx | preferences.spec.ts, accessibility.spec.ts, Nu validation |
| Health loading, errors, malformed responses, retry and cancellation | hooks/useHealth.ts, existing services/health.service.ts | feedback.spec.ts, foundation.spec.ts |
| Skip link, keyboard access, reduced motion and visible focus | layouts/RootLayout.tsx, styles/global.css | foundation.spec.ts, accessibility.spec.ts |
| Responsive layouts and 44px touch targets | layouts/RootLayout.module.css, styles/Page.module.css | responsive.spec.ts at 375px, 768px and 1440px |
| Reliable real local API readiness | root playwright.config.ts | Compiled API health endpoint before web server; no provider credentials |

### Previous lab reuse in Task 2

- Reinspected ../Lab05_EX/src/context/appReducer.js: adapted its immutable dark/light toggle into the typed UI reducer, adding explicit SET_THEME and no-op identity preservation.
- Reinspected ../Lab_03_HW/lab3/src/homeworks/SituationshipAnalyzer/situationshipReducer.js: retained pure state transitions and returning the original state for unchanged values; domain-specific state was not copied.
- Reinspected ../Lab_04_EX/src/AppNav.jsx: adapted declarative NavLink active navigation into grouped navigation shared by sidebar and drawer.
- Retained Task 1 getHealth service, Zod response validation, guarded createRoot and AbortController cleanup; extended the hook with retry.

### Task 2 verification

Verification date: 2026-12-17. Node 24.21.0, npm 11.19.0. Contract: docs/contracts/shared-ui.md.

- Baseline Task 1 typecheck, 10 unit tests and all production builds passed before Task 2 changes.
- Test-first evidence: reducer and route-validation suites failed on missing implementation imports; the existing tests and 13 contrast cases passed. Expected failures are excluded from the AI audit.
- Final npm.cmd run verify completed with exit code 0: strict compilation, ESLint, all 33 Vitest tests, production builds for all four workspaces and all 46 Chromium E2E tests passed. The final run used approved execution outside the sandbox because sandboxed Windows server teardown stalled after the assertions passed.
- Machine-readable Lighthouse and Nu result summary: docs/verification/task2.json.
- Lighthouse 13.9.0 measured the local overview using isolated headless Chromium, in mobile/desktop and dark/light configurations: Accessibility 100/100 and Best Practices 100/100 in all four runs. Screenshot audits and full-page screenshots were disabled. Reports remain in ignored .tmp/lighthouse-*.json.
- Nu HTML Checker 26.12.17 (70eb67a), run locally using Java 25: 12 production-rendered HTML documents passed with zero messages and exit code 0. Coverage includes all ten route cases (including valid/invalid dossier and 404), open preferences and open mobile drawer. Raw result: ignored .tmp/nu-production.json. Local checking avoided uploading HTML to an external validator.
- Nu initially identified a required-select placeholder error; corrected with an empty disabled option. Generic Cards now render neutral div containers, with named region semantics only when labelled. Production validation has no development-only Vite style warnings.
- Native dialog keyboard checks cover Tab and Shift+Tab. Chromium can send focus to browser chrome (document.hasFocus() is false); while document focus is active, the test requires focus inside the modal. Escape restores the trigger. No manual focus trap is introduced.
- Screenshots remain disabled; screenshot evidence is captured by the student.
- Backend handlers and shared API contracts are unchanged. Firebase, storage, petition, football data and runtime AI agents remain for subsequent tasks. No business data is fabricated.
- Lighthouse and Nu results describe the measured shell and states; they do not establish full WCAG conformance for future business features.

- Task 2 implementation commit: 1d45ff72685280dbdd47b35893be38d6d51896d1. Staged scope was restricted to Lab06_HW; no environment files, credentials, screenshots, temporary reports or unrelated lab changes were committed. Actual Task 2 failures and verified corrections are recorded in AI_FAILURE_AUDIT.md.

## Task 3 — Authentication, Polyglot Database & RBAC

| Requirement | Implementation | Verification |
|---|---|---|
| Firebase modular authentication | apps/web/src/features/auth | tests/auth-e2e/auth-flow.spec.ts |
| Firebase Admin token verification | apps/api/src/services/firebase-auth.service.ts | tests/unit/firebase-token.test.ts, auth-flow.spec.ts |
| Authentication middleware | apps/api/src/middleware/auth.middleware.ts | tests/unit/auth-rbac.test.ts |
| Trusted identity mapping | apps/api/src/services/identity.service.ts | tests/integration/identity-database.test.ts |
| PostgreSQL and Prisma | apps/api/prisma/schema.prisma | npm run db:validate, integration tests |
| Normalized users and roles | User, Role, UserRole models | database-security.test.ts |
| Indexed foreign keys | Prisma schema and migrations | database-security.test.ts |
| Append-only moderation audit log | Migration trigger and apps/api/prisma/runtime-grants.sql | database-security.test.ts |
| MongoDB domain models | apps/api/src/models/domain.models.ts | tests/unit/domain-models.test.ts |
| Protected routes | apps/web/src/features/auth/RequireAuth.tsx | tests/e2e/auth.spec.ts |
| RBAC administration | apps/api/src/routes/admin.routes.ts | auth-rbac.test.ts, auth-flow.spec.ts |
| Audit interface | apps/web/src/features/admin | auth-flow.spec.ts |

### Task 3 verification

Verification date: 2026-12-17. Node 24.21.0, npm 11.19.0.

- npm.cmd run typecheck, lint, test (68 Vitest tests) and build: exit code 0.
- npm.cmd run test:e2e: 48 Chromium tests passed, including unauthenticated /profile and /admin/audit blocking.
- npm.cmd run test:integration: 7 tests passed against a local embedded PostgreSQL test database (s3t_pulse_test, restricted runtime role) and local MongoDB (s3t_pulse_test). Covers stable UUID on repeated/concurrent sign-in, duplicate-safe concurrent grants, transactional rollback, runtime-role privileges, UPDATE/DELETE/TRUNCATE rejection and MongoDB authorId mapping.
- npm.cmd run test:auth: 7 tests passed with the Firebase Auth emulator and Firebase Admin: register/sign-out/sign-in preserves UUID, form validation, ADMIN grant and MODERATOR read with real database roles, invalid/disabled/revoked tokens return 401, auth forms fit 375/768/1440px.
- Build fix: firebase-admin hoisted @firebase/app-compat 0.2.43 (pinned @firebase/app 0.10.13), so the web bundle's @firebase/auth resolved an incompatible @firebase/app (missing _setTrustedScriptSrc). Resolved with a root override of @firebase/app-compat to 0.5.24 and lockfile re-resolution; no --force or --legacy-peer-deps.
- npm audit: 12 advisories (2 critical mongoose/mongodb, 3 high prisma/@prisma/config/effect, 7 moderate via dev-only firebase-tools). Every suggested fix is a major change (Mongoose 9, Prisma 6, firebase-tools 13) that contradicts the required Mongoose 8 / Prisma 7 stack; left open and tracked for Task 13 hardening.
- Real hosted Firebase project and hosted Atlas/PostgreSQL were not exercised by automated tests; the emulator and local databases were used.
## Task 4 — Signed Direct Media Upload

| Requirement | Implementation |
|---|---|
| Presigned PUT and verified completion | apps/api/src/services/media.service.ts |
| Authentication and rate limiting | apps/api/src/routes/media.routes.ts |
| Ticket ownership and magic bytes | apps/api/src/services/media-security.ts |
| Metadata persistence | apps/api/src/models/media.model.ts |
| Avatar multipart upload | POST /api/v2/media/avatar |
| Direct browser PUT | apps/web/src/features/media/media.service.ts |
| Progress, cancellation and retry | apps/web/src/features/media/ImageUpload.tsx |
| Security and API verification | tests/unit/media-security.test.ts, tests/unit/media-api.test.ts |

Shared build, API/web type checking and 14 new tests passed. Installation reported 3 high and 2 critical dependency findings. Full regression and provider checks are deferred to final verification at the student's request. R2 credentials, bucket CORS, lifecycle and live upload verification are pending.

## Task 5 — Social Evidence Feed & Stories

| Requirement | Implementation |
|---|---|
| Feed and Stories contract | packages/shared/src/schemas/feed.schema.ts, docs/contracts/social-feed.md |
| Verified media ownership, creation and atomic reactions | apps/api/src/services/feed.service.ts |
| Authenticated mutations and published media | apps/api/src/routes/feed.routes.ts |
| Change Streams and Pusher | apps/api/src/services/feed-realtime.ts, apps/web/src/hooks/useFeed.ts |
| Immutable revision-aware delta reducer | apps/web/src/features/justice/feed.reducer.ts |
| Composer, accessible post cards and Stories carousel | apps/web/src/features/justice/components |

Shared build, API/web type checking and 11 targeted reducer/model tests passed. Full regression and real Pusher, replica-set and R2 browser verification are deferred to final QA. Pusher credentials are not configured yet. Use a MongoDB replica set or Atlas for Change Streams. Existing legacy Stories without verified media IDs are excluded from public history. Task 4 live provider checks remain pending.

## Task 6 — Civic Evidence Hub, Reels & Petition

| Requirement | Implementation |
|---|---|
| Civic schemas | packages/shared/src/schemas/civic.schema.ts |
| Dossier privacy, ownership and server-controlled status | apps/api/src/routes/civic.routes.ts, apps/api/src/models/domain.models.ts |
| Atomic petition counter and Pusher broadcast | apps/api/src/models/petition.model.ts, apps/api/src/services/petition.service.ts |
| Reels, accessible controls and simulated telemetry | apps/web/src/features/civic/components/ReelPlayer.tsx |
| Legal and community dossiers | apps/web/src/features/civic/pages/DossiersPage.tsx, DossierDetailPage.tsx |
| Petition card and realtime recovery | apps/web/src/features/civic/components/PetitionCard.tsx |
| New tests | tests/unit/civic-contracts.test.ts, tests/integration/petition.test.ts |

Reused Lab05_HW/public/videos/demo-02.mp4 and demo-captions.vtt, the existing user-provided Samplelib street footage and captions. The allowlisted filename handcam-demo.mp4 is a demonstration asset; no actual handcam evidence or measured recoil data is claimed. An authenticated moderator or admin can publish a catalog entry using POST /api/v2/reels. No incident or signature data was seeded.

Contract tests (3), changed domain-model tests (6), and isolated local MongoDB petition integration tests (3) passed. The integration suite used a randomly named test database and verified concurrent unique and duplicate signatures. API/web type checks and targeted lint passed. Full browser QA, actual FPS, dropped frames, hosted Pusher and responsive verification remain deferred to final QA. Dossier moderation with audit logging remains a subsequent integration.

## Task 7 — Man Dan FC Crisis & Streak Tracker

| Requirement | Implementation | Verification |
|---|---|---|
| Football contracts | packages/shared/src/schemas/football.schema.ts | tests/unit/football-streak.test.ts, football-api.test.ts |
| Deterministic derived streak, revision merge, standings summary | packages/shared/src/football/streak.ts | football-streak.test.ts, tests/integration/football.test.ts |
| MongoDB matches and standings snapshots | apps/api/src/models/football.models.ts, services/football.service.ts | football.test.ts (real local MongoDB) |
| Protected MODERATOR/ADMIN updates | apps/api/src/routes/football.routes.ts | football-api.test.ts (401/403/400) |
| Change Stream football deltas and resync | apps/api/src/services/feed-realtime.ts | Code inspection; hosted Pusher pending |
| Immutable reducer, realtime hook | apps/web/src/features/football/football.reducer.ts, useFootball.ts | tests/e2e/football.spec.ts |
| Dashboard, matches, standings pages | apps/web/src/features/football/pages | football.spec.ts, navigation.spec.ts |
| Fan reaction Stories with shared upload | FanReactionsPage.tsx, EvidenceUploadForm.tsx (storyline/matchId) | football.spec.ts (guest), football.test.ts |
| Justice/Football Story separation | storyline field in feed schema, Story model, GET /posts?storyline=, useFeed delta filter | football.test.ts |

### Task 7 verification

Verification date: 2026-12-18. Node 24.21.0, npm 11.19.0.

- Contract and streak regression tests committed first (b55476f).
- npm.cmd run verify: exit code 0. Strict typecheck, ESLint, 109 Vitest tests, all builds and 51 Chromium E2E tests passed.
- npm.cmd run test:integration: 15 tests passed, including the new football suite on local MongoDB: 3-loss streak then reset after draw/win, duplicate and stale revisions not applied, corrections recalculated, exactly one of 5 concurrent identical updates applied, previous standings snapshot kept (19 → 18 gives delta +1), stale table rejected, fan reaction rejected for a scheduled match (400 INVALID_MATCH) and Stories separated by storyline.
- npm.cmd run test:auth: 7 Firebase emulator tests still pass.
- Stale E2E expectations from the Task 2 placeholders (reels, football headings, dossier detail, feed empty state) were updated to the real Task 6/7 pages; Matches and Standings pages gained a missing h1. A pre-existing strict-type error in tests/unit/media-api.test.ts (roles inferred as string[]) was fixed with a literal type.
- Not verified automatically: hosted Pusher delta delivery to two browsers, authenticated fan reaction upload through real R2, and Change Streams on a replica set. These remain for the student's final manual QA.

## Task 8 — Optimistic UI, Idempotency & Offline Queue

| Requirement | Implementation |
|---|---|
| Request and response contracts | packages/shared/src/schemas/idempotency.schema.ts, feed.schema.ts |
| Unique request indexes and transaction records | apps/api/src/models/idempotency.model.ts, domain.models.ts |
| Transactional Post, Story and desired-state Like | apps/api/src/services/idempotency.service.ts, feed.service.ts, routes/feed.routes.ts |
| IndexedDB queue, verified media references and offline image Files | apps/web/src/features/offline/offline.db.ts, offline.types.ts, offline.service.ts |
| Account-bound provider and optimistic submission | apps/web/src/features/offline/OfflineProvider.tsx, useOfflineQueue.ts, useOptimisticFeed.ts |
| Pending Sync, retry, rollback, public delta reconciliation | PendingSyncPanel.tsx, EvidenceUploadForm.tsx, PostCard.tsx, useFeed.ts |
| Tests | tests/unit/idempotency.test.ts, optimistic-feed.test.ts, tests/integration/idempotency.test.ts, tests/auth-e2e/offline.spec.ts |

Basic verification on 2026-12-21: shared build, API/web and tool type checking, targeted lint, five unit tests and three transactional integration tests passed. The integration tests used a temporary localhost MongoDB replica set and a dedicated random database, confirming twenty concurrent requests executed one increment, mismatched payload was rejected and transaction rollback worked. The instance and its temporary data were cleaned up.

The authenticated browser persistence test uses the Firebase emulator and a controlled feed API. Browser execution, real R2 offline-image uploads, production replica-set configuration, reconnect across browser tabs and Pusher delivery remain for final QA. Offline queue records persist across reload; after a fully offline reload the verified session must recover before account processing resumes. The student's requested progress checkbox records completion of basic checks; provider and browser validation remains pending.

## Task 9 — Browser WebMCP & User Consent

| Requirement | Implementation |
|---|---|
| Native API detection and cleanup | apps/web/src/features/webmcp/webmcp.types.ts, useWebMCP.ts, WebMCPProvider.tsx |
| Strict input/output tool contracts | webmcp.schemas.ts, webmcp.tools.ts |
| Evidence search, telemetry, timeline and football | webmcp.readonly.ts, webmcp.services.ts, apps/api/src/routes/civic.routes.ts |
| Explicit approval, cancellation, account binding | webmcp.consent.ts, ConsentDialog.tsx, webmcp.mutations.ts |
| Private draft and idempotency | apps/api/src/models/appeal.model.ts, routes/appeal.routes.ts, shared appeal.schema.ts |
| Manual private draft form | apps/web/src/features/webmcp/AppealDraftForm.tsx |
| Discovery | apps/web/public/llms.txt, robots.txt |

Reused Lab05_HW browser WebMCP feature detection and appeal consent patterns, Task 6 demo telemetry signal and Task 7 football calculations. Timeline describes dossier creation timestamps. Evidence search only returns published catalog reels, and telemetry is labelled SIMULATED.

Native Chromium 160.0.8195.19 with WebMCP features enabled exposed document.modelContext, asynchronous registerTool, getTools, executeTool and an execution AbortSignal. navigator.modelContext, unregisterTool and requestUserInteraction were absent. Four guest read-only tools registered successfully in the actual application and search executed against a controlled API fixture. The mutating tool requires explicit requestUserInteraction and fails closed when it is unavailable. Manual submission remains available to authenticated users. API compatibility reference: https://developer.chrome.com/docs/ai/webmcp/updates.

Basic verification: API/web/tools type checks, targeted lint, 14 unit tests and 3 isolated MongoDB replica-set API integration tests passed. Tests cover approved/denied/missing consent, account change, cancellation, duplicate executions, legacy cleanup, strict inputs, literal search, simulated telemetry, private dossier protection, authentication and duplicate private draft persistence. The temporary replica set and database were cleaned up. End-to-end authenticated native consent on a compatible browser and full Playwright regression remain for final QA.

## Task 10 — Custom MCP Server & Developer Audit Tools

| Requirement | Implementation |
|---|---|
| MCP v2, strict schemas and transports | packages/mcp-audit/src/server.ts, schemas.ts, index.ts, http.ts |
| AST and regex secret scanning | tools/scan-env-secrets.ts, security/filesystem.ts |
| Local WCAG audit | tools/audit-wcag-route.ts |
| Unified diff and one-time approval | tools/propose-a11y-patch.ts, security/approval.ts |
| Isolated fixtures and tests | tests/unit/mcp-security.test.ts, tests/integration/mcp-server.test.ts, tests/fixtures/mcp-audit/accessibility.html |

Basic verification: MCP production build, targeted ESLint, 10 new unit tests and 8 new integration checks passed across focused runs. The real stdio client discovered tools, returned structured scan findings, rejected invalid input and remained usable. Chromium and axe detected button-name, label and image-alt in the isolated fixture; a failed route closed its browser. HTTP initialization, origin rejection and missing authorization were exercised on loopback. Stale proposals, symlinks, secret diff suppression and one-time approvals were tested in temporary directories.

External approval uses the trusted host's ~/.s3t-mcp-approvals directory and a matching digest. Production OS-level isolation is still required before enabling writes. Filesystem safeguards reduce path and content races, but cannot guarantee safety against a hostile process with concurrent filesystem access. Final manual MCP Inspector, actual application route audits, Lighthouse, full WCAG review and whole-project regression remain for final QA. No screenshots were taken.

## Task 11 — Bounded QA Agent & Human Approval

| Requirement | Implementation |
|---|---|
| Model step limit, call budget, deadline | packages/mcp-audit/src/agent/qa-agent.ts, qa.schemas.ts, tool-policy.ts |
| Three MCP connections and local browser restrictions | agent/mcp-clients.ts |
| Interactive review and post-apply verification | agent/cli.ts, qa-workflow.ts |
| Contract and regression tests | docs/contracts/qa-agent.md, tests/unit/qa-agent.test.ts, tool-policy.test.ts, tests/integration/qa-workflow.test.ts |

Basic verification on 2026-12-22: MCP build and focused ESLint passed. Thirteen contract and policy tests passed. Three workflow integration tests passed across focused runs, including the actual ToolLoopAgent loop stopping after 15 model calls using the SDK mock model, an SDK approval request pausing before execution, and a temporary source fixture with denied, expired, approved and duplicate patch attempts.

Actual MCP smoke tests on an isolated localhost HTML fixture confirmed custom MCP scan, Playwright navigation, accessibility snapshot, console and network inspection, and Chrome DevTools page discovery, navigation and performance trace. Browser execution required the local Chromium executable and permission to launch it. SDK versions: ai 7.1.17, @ai-sdk/mcp 2.0.121, @playwright/mcp 0.0.88, chrome-devtools-mcp 1.17.0. DevTools v1.17 requires pageId; the QA agent discovers the selected page before tracing.

Gemini live execution requires QA_MODEL and GOOGLE_GENERATIVE_AI_API_KEY in the trusted host environment, which were absent at verification time. All seven actual application routes, Lighthouse, INP interactions, production OS network isolation, and full regression are deferred to final QA as requested. Fixture trace is not evidence of application performance targets. No screenshot evidence was captured.

## Task 12 — Remote MCP & Automated GitHub PR Reviewer

| Requirement | Implementation |
|---|---|
| Stateless HTTP MCP and strict security policy | packages/mcp-audit/src/http.ts, security/http-policy.ts, server.ts |
| Request cancellation | tools/audit-wcag-route.ts, tools/scan-env-secrets.ts |
| Browser and CDP evidence, regression comparisons | reviewer/collect-evidence.ts, review.schemas.ts, compare-evidence.ts |
| Gemini Interactions and Markdown | reviewer/gemini.ts, review.ts |
| Isolated preview and trusted publishing | repository-root .github/workflows/pr-preview.yml and pr-review.yml |
| Tests | tests/unit/remote-mcp.test.ts, tests/integration/remote-mcp-http.test.ts |

Basic verification: 10 new unit tests passed across focused runs. Actual stateless HTTP integration passed with denied missing/invalid origins, bad bearer, invalid protocol, denied patch call, read-only discovery and structured scan results. Chromium fixture collection produced seven successful route observations, detected button-name violations and generated real CDP trace files. Markdown generation without Gemini credentials produced measured findings and explicitly reported the unavailable AI review. SDK @google/genai 3.12.0 and MCP Node 2.1.3 compiled against installed declarations; targeted lint and MCP production build passed.

The actual GitHub Actions workflows reside in the repository root because nested lab workflows are not executed by GitHub. Preview uses the real test-mode API without production providers; authenticated or persistent data workflows remain unavailable. The reviewer uses a validated base comparison and bounded artifacts with current PR SHA checks. Live Gemini, native remote MCP through authorized HTTPS ingress, actual GitHub review publication, environment/branch-protection configuration, and full provider-backed preview regression must be verified after deployment and during final QA. No screenshots were taken.

## Task 13 — Security, Accessibility & Performance Hardening

| Requirement | Implementation |
|---|---|
| Strict API security headers and production configuration | apps/api/src/middleware/security.middleware.ts, config/env.ts, app.ts, server.ts |
| Global and authenticated rate limits | middleware/rate-limit.middleware.ts, protected routes |
| Media magic bytes and multipart validation | services/media-security.ts, media.service.ts, routes/media.routes.ts |
| Static frontend security policy | apps/web/public/_headers |
| WCAG styles and dark/light checks | styles/global.css, Navigation.module.css, tests/e2e/accessibility.spec.ts |
| Streaming batching and Web Vitals | hooks/useBatchedStream.ts, hooks/useWebVitals.ts, main.tsx, tests/e2e/performance.spec.ts |

Basic verification: API and web type checking, targeted ESLint, 29 focused unit/API tests passed. The tests cover real HTTP 429 on the 21st signing request, unauthorized upload, spoofed MIME rejection, valid PNG multipart upload with mocked storage, signature checks and security headers. Chromium accessibility checks on the home route passed in both themes, including keyboard focus and skip link. A real Chromium page lifecycle and theme-button interactions yielded LCP 856 ms, INP 56 ms, CLS 0 in one local development run. These are local observations, not production field metrics.

The existing direct R2 upload reads only a 12-byte ranged object prefix with ETag precondition, and its normal body never passes through Express memory. Multer 2.5.0 is retained and the bounded avatar parser uses an inclusive 5 MiB endpoint validation. The current QA Agent is CLI-only, so the reusable streaming hook is available for a future React text-streaming consumer. Production provider CSP enforcement, authenticated real R2 upload, all responsive and screen-reader checks, Lighthouse and full-project verification remain for final QA as requested.

Dependency audit on 2026-12-23 initially identified 13 affected packages. Restored the existing effect override to 3.22.6 and updated Prisma's transitive mysql2 to 3.27.0 within major version 3. Prisma client generation passed after the updates, and npm ls confirmed both versions. The resulting audit reports 9 affected packages (7 moderate, 2 critical): Firebase CLI-related glob/minimatch dependencies and the MongoDB driver/Mongoose dependency chain. Mongoose 8.24.15 is the latest verified 8.x release and resolves mongodb 6.20.0; npm's proposed remediation requires Mongoose 9, contrary to the assignment's Mongoose 8 requirement. Firebase CLI remediation proposes a major downgrade. No forced audit fix was run. Multer 2.5.0 exists and was not identified in the current audit. The unresolved vulnerabilities must be addressed before declaring production dependency security complete.

## Task 14 — Automated CI/CD and Sentry Observability

| Requirement | Implementation |
|---|---|
| Locked CI and isolated PostgreSQL, MongoDB, Firebase emulator | repository-root .github/workflows/ci.yml, existing test configs |
| Exact-SHA protected deployment | .github/workflows/deploy.yml, scripts/deploy-render.mjs, verify-release.mjs |
| Database readiness and release identity | apps/api/src/routes/readiness.routes.ts, app.ts, server.ts |
| Sentry trace/error privacy and recovery | apps/web/src/config/sentry.ts, AppErrorBoundary.tsx, main.tsx |
| Release metadata, source maps and CSP | apps/web/vite.config.ts, public/_redirects |
| Matchday performance workload | tests/load/matchday.js, tests/e2e/matchday.spec.ts |
| Deployment and operating instructions | docs/deployment.md |

Basic verification: eight focused readiness and Sentry unit/API tests passed, including an actual SDK envelope captured by an in-memory transport with synthetic sensitive data removed. Chromium matchday navigation and isolated error boundary recovery tests passed. Production frontend build passed with @sentry/react 11.29.0. The release fixture produced release.json, generated CSP with the exact synthetic Sentry origin, generated hidden source maps and injected debug IDs using CLI v4.9.0. Wrangler v4.177.0 supports commit-hash. A temporary intentionally failing local Vitest fixture returned nonzero and was removed. These fixtures are not actual production Sentry or GitHub events.

The active CI and CD files are at the repository root. CI includes the existing authenticated emulator tests, dedicated test database roles, integration tests after MCP build and Chromium install, and an audit gate. npm audit --audit-level=high still reports nine affected packages (two critical Mongoose/MongoDB and seven moderate Firebase tooling dependencies). CI and deployment are deliberately configured to fail on those critical advisories. No dependency gate was disabled. Actual GitHub workflow runs, branch rules, production migrations, deployment, Sentry ingestion and dashboard/release verification, k6 load against seeded isolated services, and full project regression remain for task 15. No production credentials or screenshot evidence were generated.

## Final Integration Verification

The final source-to-evidence cross-reference is in docs/verification.md. The regular and authenticated Chromium suites cover both storylines, shared navigation, Firebase emulator identity, PostgreSQL authorization and offline replay. Local HTTP/MCP unit and integration suites cover media ownership, MongoDB transactions, WebMCP approval, and remote protocol restrictions. Actual provider, production deployment, and security audit blockers are explicitly listed in that report.
