# Homework requirement mapping

S3T Pulse integrates Justice Hub and Man Dan FC. Task 1 establishes the foundation. Provider integrations and domain features are pending.

| Requirement | Implementation area | WBS task | Status |
| --- | --- | --- | --- |
| Homework 1 and 4 | Media social platform and media contract | 4, 5 | Pending |
| Homework 2 and 5 | Developer MCP and QA agent | 10, 11 | Pending |
| Homework 3 and 6 | Streak tracker, CI and observability | 7, 14 | Pending |
| Bonus A1 | Optimistic UI and offline queue | 8 | Pending |
| Bonus A2 | PostgreSQL, RBAC and identity mapping | 3 | Pending |
| Bonus A3 | Remote MCP and PR reviewer | 12 | Pending |
| Bonus A4 | Security and performance hardening | 13 | Pending |
| Capstone Track A | Civic evidence hub | 5, 6 | Pending |
| Capstone Track B | Man Dan FC | 7 | Pending |
| Browser WebMCP | User-facing agent tools | 9 | Pending |
| Shared architecture | Monorepo foundation and UI architecture | 1, 2 | In progress |
| Production delivery | Deployment and final verification | 14, 15 | Pending |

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
