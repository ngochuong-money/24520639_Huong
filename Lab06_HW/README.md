# S3T Pulse — Verified Civic & Media Hub

S3T Pulse combines Justice Hub and Man Dan FC in one application for Homework 1–6, Bonus A1–A4, and Capstone Track A.

- **Justice Hub** provides the evidence feed, stories, handcam reels, evidence dossiers, and community petition.
- **Man Dan FC** provides the crisis dashboard, losing streak tracker, match results, league standings, and fan reactions.
- Both storylines share Firebase authentication, PostgreSQL identity and RBAC, MongoDB domain data, signed Cloudinary media, Pusher realtime updates, and the offline queue.
- Browser WebMCP tools provide discovery and consent-based actions. Developer QA uses MCP v2, Playwright, Chrome DevTools, and a bounded ToolLoopAgent with human patch approval. The GitHub reviewer publishes findings for maintainers.

## Run locally

Use Node.js 24 and npm 11. Run commands from Lab06_HW. Copy each .env.example to .env only when the target does not already exist.

    npm.cmd ci
    npm.cmd run db:generate -w @s3t/api
    npm.cmd run db:migrate -w @s3t/api
    npx.cmd playwright install chromium
    npm.cmd run dev

The web app runs at http://127.0.0.1:5173 and proxies /api to Express at http://127.0.0.1:3000. Liveness is at /api/v2/health and dependency readiness is at /api/v2/ready. Configure a MongoDB 8 replica set and a PostgreSQL instance for full local workflows. Apply Prisma migrations with the owner credential and use the restricted runtime role for the API. Windows local PostgreSQL helpers are npm.cmd run db:local and npm.cmd run db:setup-local.

## Workspace and environment

| Directory | Purpose |
|---|---|
| apps/web | React 19, React Router, Vite, accessible UI, browser WebMCP, Web Vitals and Sentry |
| apps/api | Express 5, Zod, Mongoose 8, Prisma, Firebase Admin, Cloudinary and Pusher |
| packages/shared | Strict TypeScript schemas and domain rules |
| packages/mcp-audit | Stdio and authenticated HTTP MCP, QA CLI, Gemini PR reviewer |
| tests | Vitest, Supertest, Playwright, axe and k6 |
| repository .github/workflows | CI, exact-release deployment, isolated preview and reviewer |

Use the templates under apps/api, apps/web and packages/mcp-audit. Frontend variables hold public provider configuration only. Keep Firebase Admin, Cloudinary, Pusher, database, Gemini and Sentry upload credentials server-side. Use a dedicated MongoDB database ending in _test and separate PostgreSQL test runtime and owner URLs for integration and emulator E2E.

## Verification and developer QA

    npm.cmd run verify
    npm.cmd audit --audit-level=high
    npm.cmd run build -w @s3t/mcp-audit
    npm.cmd run qa -- /justice desktop audit

Verify runs TypeScript, lint, Vitest, production builds, integration, regular Chromium E2E and authenticated Firebase emulator E2E. The QA CLI uses a configured Gemini model and isolated local browser MCP sessions. The authenticated HTTP MCP endpoint requires a trusted Origin, explicit protocol version and bearer token.

## Deployment and evidence

### Live deployment

| Component | URL |
|---|---|
| Web app (Vercel) | https://s3t-pulse-24520639.vercel.app |
| API (Render, Singapore) | https://s3t-pulse-24520639-api.onrender.com/api/v2/health |
| API readiness | https://s3t-pulse-24520639-api.onrender.com/api/v2/ready |

> The API runs on Render's free plan and sleeps when idle. The first request after a pause can take about 50 seconds.

Production stack: Vercel (web), Render (API and POST /mcp), MongoDB Atlas (database lab06_homework), Neon PostgreSQL (Singapore), Firebase Auth (Email/Password), Cloudinary (signed private image uploads), Pusher Channels (ap1) and Sentry (React). Credentials are configured only in the Render and Vercel environment settings and are not stored in the repository.

Verified on 2026-12-24 from outside the browser: API /health and /ready return 200 with release 1e8172b; the web home page and direct deep links return 200 with the security headers from vercel.json; the built bundle targets the Render API, Firebase and Pusher; the API answers CORS preflight for the Vercel origin. The Prisma migration was applied to Neon, and the API runtime role s3t_runtime passes the start-up privilege check (no CREATEDB/CREATEROLE, insert/select only on the audit log). Browser flows (sign-up, upload, realtime, agents) and Sentry ingestion are checked manually by the student.

This deployment was performed manually from the provider dashboards. The automated CD workflow remains blocked by the enabled npm audit gate (Mongoose 8 advisories). The CD workflow requires a successful protected CI run, checks exact commit identity, performs migrations under an isolated owner account, and verifies API and frontend releases before reporting success.

See [deployment](docs/deployment.md) for provider configuration, [verification](docs/verification.md) for measured results and blockers, and [Homework mapping](HOMEWORK_MAPPING.md) for source and test traceability. The audit gate remains enabled while the assignment-required Mongoose 8 dependency chain has critical advisories. Live Defense is excluded.
