# EvidenceHub — Lab 6

An integrated Social Evidence Platform for #JusticeForHimassTanVuu.

## Scope

Exercises 0.1–3.2 and Sprints 1–3. Homework 1–3 are excluded.

## Features

- Firebase authentication with an accessible native dialog
- Accessible social evidence feed with stories
- Real-time Pusher synchronization (deduplicated by `_id`)
- Signed direct media uploads to Cloudflare R2 with progress, cancel and retry
- Secure Express APIs with Firebase Bearer verification
- MongoDB metadata persistence with idempotent post creation
- Custom MCP developer audit tools (`check_env_leaks`, `audit_wcag_buttons`)
- Bounded AI QA agent (20 steps, human-approved patches)
- Automated CI quality gates
- Career readiness page

## Setup

Install dependencies in `client`, `server` and `mcp-server` using `npm ci`
(`npm.cmd ci` in Windows PowerShell).

Create local `.env` files from the matching `.env.example` templates and configure
Firebase, MongoDB, Pusher, Cloudflare R2 and the QA model provider (Gemini).

## Run the Application

Frontend:

    cd client
    npm run dev

Backend:

    cd server
    npm run dev

Developer QA:

    cd mcp-server
    npm run build
    npm run qa

## Verification

Run in each package:

    npm run typecheck
    npm run lint
    npm run test
    npm run build

Frontend E2E:

    npm run test:e2e

## Documentation

- AGENTS.md
- project-rules.md
- TASK_DECOMPOSITION.md
- EXERCISE_MAPPING.md
- AI_FAILURE_AUDIT.md

## Security

Never commit environment credentials. All source mutations performed by the QA agent
require explicit human approval in the developer terminal.

## Verification Status

Local results (2026-12-13, Windows, Node 24):

| Package | typecheck | lint | Vitest | build |
|---|---|---|---|---|
| client | PASS | PASS | 54 passed | PASS |
| server | PASS | PASS | 42 passed | PASS |
| mcp-server | PASS | PASS | 46 passed | PASS |

- Playwright E2E: 25 passed (mocked feed API).
- GitHub Actions "Lab 6 CI": run 49093659002 on commit a7275da passed every job (no tracked env files; quality gates for client, server and mcp-server; Playwright E2E; final gate).
  The first run (49093370041) failed on `npm ci` under Node 22 and was fixed by moving CI to Node 24 (see AI_FAILURE_AUDIT.md LAB06-TASK10-004).
- Not yet verified: live Gemini agent run (needs an API key), INP with a real interaction,
  Lighthouse and W3C Nu checks, and manual end-to-end flows with real Firebase, R2 and Pusher.
