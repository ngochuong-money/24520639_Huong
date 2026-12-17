# S3T Pulse — Verified Civic & Media Hub

One integrated application for Justice Hub and Man Dan FC, covering Homework 1–6, Bonus A1–A4 and the Lab 6 Capstone. Live Defense is excluded.

## Foundation

React 19, Vite, React Router v7 and TypeScript Strict Mode run in apps/web.
Express 5 and Mongoose 8 infrastructure run in apps/api.
packages/shared exports Zod contracts. packages/mcp-audit exports audit schemas and the 15-step Homework QA configuration.
Vitest and Playwright verify local foundation behavior.

## Setup

Use Node.js 24 and npm 11. TypeScript is pinned to ~6.0.3.
Run these commands from Lab06_HW in Windows PowerShell.

```powershell
npm.cmd ci
Copy-Item apps/api/.env.example apps/api/.env
Copy-Item apps/web/.env.example apps/web/.env
npx.cmd playwright install chromium
npm.cmd run dev
```

Frontend runs at http://127.0.0.1:5173. API runs at http://127.0.0.1:3000.
The frontend proxies /api to the API. GET /api/v2/health reports application liveness.
Development supports an empty MongoDB URI. Production requires a configured, reachable MongoDB database.
The API loads apps/api/.env for both workspace development and compiled startup.
Never put private credentials in VITE variables. Real .env files are ignored.

## Verification

```powershell
npm.cmd run verify
```

This runs strict compilation, lint, Vitest, production builds and Chromium E2E checks.
The shared package is built before its consumers. Tests and tool configs are included in type checking.
E2E starts local services and checks rendering, live API connectivity, 404 navigation, keyboard focus, browser console and overflow at 375px, 768px and 1440px.
Automatic screenshots are disabled because the student captures evidence after implementation.

Individual gates are available through typecheck, lint, test, build and test:e2e scripts.
Use `npm.cmd run dev:web` or `npm.cmd run dev:api` for individual services.
After building, start the compiled API with `npm.cmd run start -w @s3t/api`.

## Scope and remaining integrations

Tasks 1 and 2 provide the application foundation, shared responsive shell, persistent dark/light theme, Split Context, native dialogs and validated routes for both storylines. Domain features, Firebase authentication, R2 uploads, Pusher, PostgreSQL/Prisma, runtime MCP, approval enforcement, Sentry, CI and production deployment belong to subsequent tasks.
Database infrastructure verification in Task 1 covers types and startup behavior. A real MongoDB connection requires local configuration.
Agent configuration tests verify configuration values. Runtime bounds and approval enforcement require Tasks 10–11.

## Dependency audit

On 2026-12-17 npm audit reported two critical dependency entries through Mongoose 8.24.15 and its MongoDB driver 6.20.0. The driver also has high and moderate advisories. The assignment pins the Mongoose major to 8, whose latest release currently requires driver ~6.20.0.
The audit's proposed upgrade is Mongoose 9.13.6. Changing this required major or overriding its driver needs a compatibility decision and further database verification.
Foundation runs with an empty database URI and uses no real database credentials in automated tests.
Production deployment remains blocked by the unresolved dependency findings and unverified provider integrations.

The SRV issue affects mongodb+srv connections. The advisory documents mongodb host lists as a workaround for that issue. Other driver findings remain subject to their own conditions. [SRV advisory](https://github.com/advisories/GHSA-qmhq-mh7j-xr7c), [timeout advisory](https://github.com/advisories/GHSA-77w5-j825-v4qm), [OIDC advisory](https://github.com/advisories/GHSA-c5cf-gf4q-92vj).

See project-rules.md, TASK_DECOMPOSITION.md, AGENTS.md, HOMEWORK_MAPPING.md and AI_FAILURE_AUDIT.md for requirements, progress and traceability.


## Shared UI and routes

The overview is at `/`. Justice Hub uses `/justice`, `/justice/reels`, `/justice/dossiers` and `/dossier/:id` (24 hexadecimal characters). Man Dan FC uses `/football`, `/football/standings` and `/football/reactions`. Unknown routes render the shared 404 page. Business pages clearly indicate services that are not connected yet.

Components use CSS Modules and shared tokens. Theme preference is persisted locally; blocked storage falls back to in-memory state. Desktop navigation becomes a native dialog drawer below 1024px. Display preferences are available from the header.

E2E builds and starts the real API in test mode, waits for its health endpoint, then starts Vite. Provider database variables are empty in that process. This avoids tsx watch's Windows sandbox account-lookup failure and prevents a frontend-only readiness check from hiding API startup failures.

Task 2 verification details, measured Lighthouse scores and local Nu HTML results are in HOMEWORK_MAPPING.md.
