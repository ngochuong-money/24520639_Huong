# Deployment and observability

The GitHub repository contains multiple labs. Set the Render service root directory to Lab06_HW and use Node 24 with npm 11. GitHub workflow files live in the repository root.

## Required checks

The CI Quality Gates workflow uses npm ci, a temporary PostgreSQL 17 database with separate migration owner and restricted runtime role, MongoDB 8 replica set, and Firebase Auth emulator for authenticated browser tests. It runs type checking, lint, unit tests, production build, integration and regular/authenticated Playwright tests, then npm audit --audit-level=high. Screenshots and videos are disabled as requested. Configure main to require the Quality Gates and PR Preview QA checks, a human approval, resolved conversations, up-to-date branches, dismissal of stale approvals, and blocked force pushes. Restrict bypass permissions. Configure the production environment to allow only main and require a human reviewer.

The dependency audit remains blocked by MongoDB/Mongoose critical advisories under the mandatory Mongoose 8 stack. Keep the audit gate enabled. Do not deploy while it fails.

## Production providers

- Render Web Service, root Lab06_HW, build npm ci && npm run build -w @s3t/shared && npm run build -w @s3t/api, start npm run start -w @s3t/api. Set the health check to /api/v2/ready, disable automatic deploys, configure NODE_ENV=production, exact HTTPS CLIENT_ORIGIN/CORS_ALLOWED_ORIGINS, and TRUST_PROXY_HOPS only according to the actual proxy topology.
- MongoDB Atlas 8, managed PostgreSQL, Firebase Auth, Cloudflare R2 and Pusher. Configure the existing API .env.example values in Render. Keep the PostgreSQL runtime user restricted using the existing runtime-grants.sql. Keep migration credentials separate from runtime credentials.
- Cloudflare Pages, Direct Upload project, disable Git integration auto-deploy. Build artifacts Lab06_HW/apps/web/dist. The SPA _redirects file supports direct navigation. Vite generates exact provider CSP origins from configured public frontend variables. The policy is report-only pending provider traffic verification.
- Sentry React project, staging and production environments, production sampling 0.1 and staging sampling 1. Browser DSN is public. Source maps are uploaded privately and removed from deployed assets.

## GitHub production environment values

Secrets are RENDER_API_KEY, CLOUDFLARE_API_TOKEN, MIGRATION_DATABASE_URL, SENTRY_AUTH_TOKEN. Configure provider-scoped credentials in the protected environment rather than repository PR workflows.

Variables are RENDER_SERVICE_ID, PRODUCTION_API_URL (HTTPS origin without a path), PRODUCTION_WEB_URL (HTTPS origin without a path), CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_PROJECT_NAME, SENTRY_ORG, SENTRY_PROJECT, VITE_SENTRY_DSN, VITE_API_BASE_URL (HTTPS API URL ending /api/v2), VITE_R2_MEDIA_ORIGINS (comma-separated exact signed-upload and media origins), the existing VITE_FIREBASE_* and VITE_PUSHER_* public variables.

Production Deployment accepts a successful push workflow from this repository's main branch, checks the current SHA before each mutation, uses a protected environment, uploads Sentry source maps and performs Prisma migrations with the separate owner credential. The Render API receives commitId, the deploy ID is polled until live, and the readiness response must match the verified commit. Cloudflare Pages receives the same commit hash, followed by a release.json and SPA route check. Provider credentials are never printed.

## Verification

Run npm.cmd run verify for the full local checks with isolated test databases and Firebase emulator. Build with SENTRY_UPLOAD_SOURCEMAPS=true and a release SHA to generate source maps for the trusted deployment upload. The local Sentry fixture uses an in-memory transport; verify real ingestion and release association in staging with a temporary isolated error, inspect the envelope and Web Vitals dashboard, and remove any temporary trigger. Do not expose a production test button. Sentry SDK v11 uses dataCollection and static trace lifecycle to sanitize errors and transactions while preserving measured vitals. Session replay, request data and user identity collection are disabled.

Run k6 run --summary-export=matchday-results.json tests/load/matchday.js against an isolated local API with seeded data or authorized HTTPS staging. Remote execution requires BASE_URL, AUTHORIZED_STAGING_ORIGIN and ALLOW_STAGING_LOAD=true. Keep the production rate limits. Record actual status, p95 and failure counts. The local browser matchday test verifies route navigation and interactions, not load capacity.

After pushing, run the real CI rejection verification on a disposable branch with an intentionally failing fixture, close the PR after observing the failed status, and never merge the fixture. Production provisioning and live verification are deferred until task 15.

References:
- https://api-docs.render.com/reference/create-deploy
- https://developers.cloudflare.com/pages/how-to/use-direct-upload-with-continuous-integration/
- https://docs.sentry.io/platforms/javascript/configuration/options/
