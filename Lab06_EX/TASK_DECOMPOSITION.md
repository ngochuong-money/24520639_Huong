# WBS — Lab 6: Media Social Architecture, AI Agents & Career Readiness

## Execution Rules

- Build Exercises 0.1–3.2 and Sprints 1–3 as one integrated full-stack web application.
- Follow project-rules.md and Lab 6 specifications.
- Reuse compatible Lab 5 functionality.
- Organize exercise-specific code into folders named exercise-0.1, exercise-0.2, exercise-1.1, exercise-1.2, exercise-2.1, exercise-2.2, exercise-3.1, and exercise-3.2 within the appropriate frontend, backend, or MCP workspace.
- Reuse shared components, hooks, services, and utilities without duplicating logic.
- Build a clean, modern, accessible, and responsive UI.
- Follow Contract → Fail Test → Implement → Refactor.
- Verify actual SDK versions and API signatures before implementation.
- Verify each task before committing and proceeding.
- Maintain AGENTS.md and AI_FAILURE_AUDIT.md.
- Record only genuine AI failures; never intentionally generate faulty application code or fabricate failures.
- Use isolated test fixtures for required defect-detection tests.
- Exclude Homework 1–3 and Live Defense.

---

## 1. Project Setup & Shared Architecture

- [x] Inspect and reuse compatible Lab 5 functionality. Configure React 19 + Vite, TypeScript Strict Mode, Zod v4, React Router v7, Express 5, Mongoose 8, Firebase v10+, MongoDB, and Pusher. Prepare MCP Server v2, ToolLoopAgent, Vitest, and Playwright. Establish exercise-based folder organization, API contracts, shared navigation, responsive layout, environment configuration, and development scripts.
- [x] Verify application startup, dependency compatibility, TypeScript compilation, routing, responsive layout, keyboard navigation, and Console cleanliness.
- [x] Commit: `chore: setup lab6 workspace and shared architecture`

## 2. Exercise 0.1 — React 19, TypeScript Strict & Auth Hygiene

- [x] Use React 19 createRoot and StrictMode, strict TypeScript interfaces, and Zod schemas for credentials and registration. Modernize Firebase authentication using the modular SDK, eliminate keystroke-triggered auth subscriptions, and implement accessible native dialog forms with useId(), linked labels, native onSubmit, and secure environment configuration.
- [x] Basic verification: 9 Vitest tests PASS (7 authentication schemas), strict TypeScript + production build PASS, oxlint PASS. Browser smoke check PASS: Firebase initialization, native dialog, mismatched-password rejection, Escape close, no page errors or horizontal overflow at 375px. Source review confirms stable auth effect and unsubscribe cleanup; no any or legacy auth/render APIs. client/.env is ignored; only public Firebase Web Config reused from Lab05_HW.
- [x] Commit: `feat: implement strict types and authentication hygiene`

## 3. Exercise 0.2 — Native FormData & Delta Feed Sync

- [x] Replace browser-side Node.js form-data with native FormData, remove manual multipart boundaries, eliminate legacy ReferenceError bugs and JSX debugging statements, use stable key={post._id}, and replace clickable div elements with semantic buttons. Implement usePusherDelta with immutable state updates, _id deduplication, no full-feed refetches, and proper subscription cleanup.
- [x] Basic verification: 19 Vitest tests PASS (10 new delta-feed/FormData tests), frontend strict TypeScript/build and oxlint PASS; backend typecheck/build PASS. Real API returns HTTP 200 [] with CORS. Chrome + real Pusher smoke check PASS: new posts, duplicate/invalid event handling, newest-first ordering, late history preserving live posts, zero event-driven refetches, Like aria-pressed, socket cleanup on navigation, no page errors or overflow at 375px. Native FormData is verified at utility level; multipart transport awaits the upload task. History persistence belongs to Exercise 1.2; test events are temporary. Pusher config is reused from Lab05_HW with a separate Lab6 channel and ignored environment files.
- [x] Commit: `feat: implement native formdata and delta feed synchronization`

## 4. Sprint 1 — Social Evidence Feed

- [x] Evolve the Lab 5 Evidence Dashboard into the #JusticeForHimassTanVuu Social Evidence Feed. Implement strictly typed PostProps and StoryProps, StoriesStrip, EvidenceUploadForm, and PostStream. Integrate authentication, usePusherDelta, and accessible Like, Verify, and Share buttons with appropriate dynamic ARIA attributes and authorization.
- [x] Basic checks passed: 30 unit tests, strict TypeScript, oxlint and build; browser checks for preview/removal, draft reset, keyboard actions, Share, permissions, real Pusher posts/deduplication and 375/768/1440px layout. No page errors or duplicate-key warnings. Authenticated form checks used component props. Scope: static story categories, draft preparation and local Like; Verify stays disabled until its authorized backend exists.
- [x] Commit: `feat: integrate social evidence feed`

## 5. Exercise 1.1 — Presigned Cloud Media Storage

- [x] Implement the R2 storage layer: media schemas, 300-second signed pending keys, metadata model, ownership/completion checks and direct binary upload helper. API/auth middleware and form integration belong to Tasks 6?7.
- [x] Basic local checks: 16 backend and 33 frontend tests PASS; TypeScript, oxlint and builds PASS. Local SDK signing includes Content-Type and Content-Length. Service and transport checks use mocks.
- [x] Commit: `feat: implement presigned cloud media storage`

R2 is configured. Live HTTP checks PASS: bucket access, CORS preflight, presigned PUT, MIME/size/ETag verification, conditional copy and public image retrieval. Both temporary test objects were deleted. Express/Firebase integration and MongoDB persistence passed in Task 6; form/progress integration remains for Sprint 2. Setup and API contracts: `server/src/exercises/exercise-1.1/README.md`. npm audit reports 2 critical entries in the inherited Mongoose 8/MongoDB driver dependency; the proposed Mongoose 9 upgrade conflicts with the lab version requirement.

## 6. Exercise 1.2 — Express 5 Signing API & Media Security

- [x] Implement Express 5 async error handling, Mongoose 8 Post schema with authorUid, mediaUrl, caption, timestamps, and compound indexes. Build authenticated POST /api/v2/media/sign and POST /api/v2/posts with Firebase Bearer token verification and Zod validation. Restrict uploads to JPEG, PNG, and WebP, maximum 5 MB, signed ContentType, and presigned URL expiration <= 300 seconds where applicable. For avatar proxy uploads, enforce the Lab-specified secure Multer version, 5 MB limit, and binary magic-byte validation.
- [x] Basic checks passed: 36 backend and 33 frontend tests; TypeScript, oxlint and builds. Real isolated-user smoke check passed for Firebase 401/valid auth, invalid MIME 400, 300-second signing, R2 PUT/binary completion, MongoDB persistence/history, Pusher delivery, duplicate uploadId 409 and valid/forged avatar handling. Test user/documents/objects removed. No 300-second expiration wait was performed.
- [x] Commit: `feat: implement secure express media APIs`

## 7. Sprint 2 — Signed Direct Media Upload

- [x] Implement ImageUpload and integrate it with EvidenceUploadForm. Connect authenticated signing, direct cloud upload, and post metadata persistence using native fetch or XMLHttpRequest. Add image previews, animated progress, cancellation, retry, accessible feedback, and real-time feed synchronization without full collection refetches.
- [x] Verify end-to-end cloud upload, invalid file rejection, authentication protection, upload progress, failure recovery, MongoDB persistence, live feed updates, and zero leaked storage credentials.
- [x] Commit: `feat: integrate authenticated direct media upload pipeline`
- [x] Follow-up: server-side idempotency key (clientRequestId) prevents duplicate posts when Retry follows a lost 201 response.

## 8. Exercise 2.1 — Custom MCP Server

- [x] Implement a TypeScript MCP server using the Lab-specified @modelcontextprotocol/server v2 and zod/v4. Register check_env_leaks and audit_wcag_buttons with strict input/output schemas, structuredContent, authorized workspace access, and redacted secret findings. Enforce stdout JSON-RPC discipline, stderr logging, structured isError responses, and strict Origin validation with localhost binding when using Streamable HTTP.
- [x] Verify tool registration, schema validation, structured outputs, synthetic defect detection, restricted filesystem access, protocol integrity, and runtime error handling.
- [x] Commit: `feat: implement custom mcp developer audit server`

## 9. Exercise 2.2 — ToolLoopAgent & Browser QA

- [x] Implement a bounded ToolLoopAgent with the Lab-specified stopWhen contract and a maximum of 20 steps. Require explicit toolApproval before mutating actions such as applyPatch. Integrate Playwright MCP browser_snapshot and Chrome DevTools MCP for accessibility, LCP, INP, network, CORS, and Console inspection. Build an authorized developer QA workflow for detecting defects, inspecting source code, proposing repairs, and verifying approved changes.
- [x] Verify agent termination, browser snapshots, performance inspection, tool failures, prompt-injection boundaries, approved patch execution, and zero mutations after denied or failed approval.
- [x] Commit: `feat: implement bounded agent and browser qa workflow`

## 10. Exercises 3.1–3.2 — CI Gates, Sprint 3 & Final QA

- [ ] Complete root AGENTS.md with setup, commands, coding rules, security boundaries, and PR validation. Configure GitHub Actions with tsc --noEmit, ESLint, Vitest, Playwright E2E, and production build gates. Integrate Sprint 3 custom MCP tools and browser QA verification. Add a lightweight Career Readiness section covering the six skill areas from Exercise 3.2. Maintain AI_FAILURE_AUDIT.md with genuine failures only, including the original prompt, faulty output, root cause, verified correction, and evidence.
- [ ] Verify all exercises and sprints, isolated synthetic defect detection, local automated tests, actual GitHub Actions results, application integration, and the complete Final QA Checklist.
- [ ] Commit: `feat: complete ci governance career readiness and final integration`

---

## Final QA Checklist

### Architecture & Functionality

- [ ] All Exercises 0.1–3.2 and Sprints 1–3 are integrated into one application.
- [ ] Exercise-specific folders are correctly organized.
- [ ] React 19, TypeScript Strict Mode, and Zod validation work correctly.
- [ ] Firebase authentication and Pusher delta synchronization work correctly.
- [ ] No duplicate subscriptions, stale responses, or resource leaks.
- [ ] Signed direct media upload and MongoDB persistence work correctly.
- [ ] MIME restrictions, 5 MB limits, and signing security are verified.
- [ ] No deprecated APIs, dead endpoints, or leaked secrets.

### MCP & Agent Safety

- [ ] Custom MCP Server v2 and both audit tools work correctly.
- [ ] Structured tool outputs and protocol error handling are verified.
- [ ] ToolLoopAgent terminates within 20 steps.
- [ ] Mutating actions require explicit human approval.
- [ ] Denied approval causes zero mutations.
- [ ] Playwright MCP and Chrome DevTools MCP verification is completed.

### Automated Verification

- [ ] TypeScript tsc --noEmit passes.
- [ ] ESLint passes.
- [ ] Vitest unit tests pass.
- [ ] Playwright E2E tests pass.
- [ ] Production build succeeds.
- [ ] GitHub Actions CI gates pass.

### UI & Accessibility

- [ ] Lighthouse Accessibility: 100/100.
- [ ] Lighthouse Best Practices: 100/100.
- [ ] W3C Nu HTML Checker passes where applicable.
- [ ] Responsive layout at 375px, 768px, and 1440px.
- [ ] No horizontal scrolling.
- [ ] Keyboard navigation using Tab and Enter.
- [ ] Accessible forms, dialogs, buttons, and status feedback.
- [ ] Console free of application errors and React warnings.

### Documentation & Delivery

- [ ] AGENTS.md is complete.
- [ ] WBS.md is up to date.
- [ ] AI_FAILURE_AUDIT.md contains genuine AI failures only.
- [ ] No fabricated failures or verification results.
- [ ] All 10 substantive Git commits are completed.
- [ ] Remaining blockers and limitations are documented.