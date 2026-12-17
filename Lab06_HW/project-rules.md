# Project Rules — Lab 6 Homework & S3T Pulse Capstone

## 1. Assignment Compliance & Scope

- Follow all Homework, Bonus Homework, and Capstone requirements specified in the provided assignment slides.
- Assignment specifications, explicit instructions, and acceptance criteria in the provided slides take precedence over these project rules whenever conflicts arise.
- Complete Homework 1–3, Bonus A1–A4, and the S3T Pulse Capstone as one integrated full-stack application.
- Unify compatible functionality from Labs 1–6 into a single production-oriented platform.
- Integrate both storylines:
  - Track A: #JusticeForHimassTanVuu.
  - Track B: Man Dan FC Crisis & Streak Tracker.
- Do not create separate websites for individual homework or bonus assignments.
- Inspect and reuse compatible functionality from previous labs before introducing new implementations.
- Exclude Live Defense and its associated deliverables.
- Prioritize assignment compliance, functional completeness, security, accessibility, maintainability, and verified behavior.
- Avoid unnecessary features, duplicated logic, overengineering, and excessive documentation.
- Never mark a task complete without actual verification.
- Do not invent missing assignment requirements. Report ambiguities or blockers explicitly.

## 2. System Architecture & Repository Structure

- Build S3T Pulse as one integrated monorepo.
- Follow the repository structure specified in the Capstone slides:

  s3t-pulse-capstone/
  ├── AGENTS.md
  ├── AI_FAILURE_AUDIT.md
  ├── project-rules.md
  ├── TASK_DECOMPOSITION.md
  ├── HOMEWORK_MAPPING.md
  ├── .github/
  │   └── workflows/
  │       └── ci.yml
  ├── apps/
  │   ├── web/
  │   └── api/
  ├── packages/
  │   └── mcp-audit/
  └── tests/
      └── e2e/

- Preserve the existing Lab06_HW repository root.
- Do not create an unnecessary nested repository.
- Add shared packages, schemas, utilities, and configuration only when justified by actual reuse.
- Maintain four architectural layers:
  1. Frontend Layer.
  2. Backend & Media API Layer.
  3. Data & Persistence Layer.
  4. Dual-Agent Layer.
- Maintain clear boundaries between frontend, backend, database, storage, and agent functionality.
- Share authentication, navigation, design tokens, API contracts, and reusable application logic across both storylines.
- Avoid duplicating infrastructure for individual homework requirements.

## 3. Technology Stack & Dependency Governance

### Required Technologies

- React 19.
- Vite.
- TypeScript Strict Mode.
- React Router v7.
- Zod runtime validation.
- Express 5.
- MongoDB 8 and Mongoose 8.
- Firebase v10+ modular authentication.
- Pusher and MongoDB Change Streams.
- Signed direct cloud media storage.
- Browser-native WebMCP.
- Custom MCP Server v2.
- Vercel AI SDK ToolLoopAgent.
- Vitest.
- Playwright.
- Playwright MCP.
- Chrome DevTools MCP.
- GitHub Actions.
- Sentry and Core Web Vitals monitoring.

### Advanced Homework Technologies

- PostgreSQL and Prisma for normalized relational data, RBAC, and moderation audit logs where required by the bonus specifications.
- AI token streaming and INP optimization.
- Advanced media validation and enterprise HTTP security headers.
- Additional technologies explicitly required by the Homework or Bonus slides.

### Dependency Rules

- Verify actual package versions, SDK exports, API signatures, and compatibility before implementation.
- Follow assignment-specified SDK versions.
- Do not invent unsupported APIs or silently substitute incompatible versions.
- Report unavailable dependencies and environment limitations explicitly.
- Commit dependency lockfiles.
- Avoid unnecessary dependencies.

### Prohibited Technologies

- ReactDOM.render.
- Create React App.
- gridfs-stream.
- Firebase v8 namespaced and compatibility APIs.
- MUI v4 makeStyles.
- Obsolete Mongoose callbacks.
- Dead Heroku endpoints.
- styled-components v5.
- Node-only form-data in browser code.
- Unnecessary legacy storage integrations.

## 4. React 19 & TypeScript Architecture

- Use React 19 createRoot(), StrictMode, functional components, and Hooks.
- Enable TypeScript strict mode across relevant application packages.
- Use explicit types for component props, state, actions, API contracts, database models, and agent tools.
- Do not use explicit any annotations.
- Avoid unsafe type assertions and unjustified non-null assertions.
- Never suppress compiler errors to bypass type safety.
- Treat external data as unknown until validated.
- Use Zod at runtime boundaries, including API responses, form fields, and agent tool inputs.
- Infer TypeScript types from Zod schemas where practical.
- Keep React rendering pure and declarative.
- Separate components, hooks, services, schemas, and utilities where useful.
- Use stable unique keys for rendered collections.
- Use type="button" for non-submit buttons.
- Use native browser APIs where appropriate.
- Reuse shared components instead of duplicating UI implementations.

## 5. State Management & Lifecycle

- Use pure useReducer and Split Context patterns for shared application state where required.
- Separate unrelated state domains to prevent unnecessary consumer rerenders.
- Keep reducers deterministic and immutable.
- Never perform network requests, generate random IDs, or execute other side effects inside reducers.
- Keep local UI state local.
- Derive filtering, pagination, validation, and visible data during rendering where appropriate.
- Avoid redundant state and unnecessary effect waterfalls.
- Use effects only for external synchronization.
- Maintain complete effect dependencies and proper cleanup.
- Cancel obsolete HTTP requests using AbortController.
- Handle AbortError separately.
- Do not use didCancel flags or suppress dependency warnings to conceal lifecycle problems.
- Prevent stale responses, duplicate events, and race conditions.
- Verify lifecycle behavior under React StrictMode.

## 6. Routing, UI & Accessibility

- Use React Router v7 with shared layouts, nested routes, Outlet, NavLink, and validated route parameters.
- Implement dynamic dossier routing using /dossier/:id as specified.
- Provide consistent navigation between both storylines and relevant application modules.
- Maintain a modern, professional, responsive, and visually consistent developer-oriented interface.
- Use CSS Modules or Tailwind CSS consistently.
- Reuse shared design tokens, typography, spacing, and interactive components.
- Use semantic HTML5, CSS Grid, Flexbox, and container queries where required.
- Implement accessible responsive drawers and native dialog modals.
- Provide accessible loading, empty, error, unauthorized, and 404 states.
- Maintain logical headings, semantic landmarks, accessible labels, and meaningful status feedback.
- Associate validation errors with aria-invalid and aria-describedby.
- Ensure keyboard navigation and prominent focus-visible indicators.
- Prevent keyboard navigation traps.
- Provide minimum 44x44 CSS pixel interactive touch targets.
- Maintain contrast ratios of at least 4.5:1 across the developer dark theme as required by the assignment.
- Target WCAG 2.2 AA and assignment-specified EAA accessibility requirements.
- Achieve Lighthouse Accessibility >= 95 as required by the Capstone rubric.
- Retain Lighthouse Accessibility and Best Practices 100/100 as project quality targets.
- Verify responsive layouts at 375px, 768px, and 1440px.
- Prevent unintended horizontal scrolling.
- Respect prefers-reduced-motion.
- Reserve space for media and loading states to minimize CLS.
- Validate rendered HTML with W3C Nu HTML Checker where applicable.
- Never render untrusted HTML using dangerouslySetInnerHTML.
- Do not claim accessibility or legal compliance without sufficient verification.

## 7. Integrated Storylines & Application Features

### Track A — #JusticeForHimassTanVuu

- Implement the required social evidence media platform.
- Integrate Handcam POV video Reels with smooth playback targeting 60fps.
- Implement the Recoil Telemetry HUD according to the assignment specifications.
- Implement legal and community evidence dossiers.
- Support required evidence browsing, filtering, and detail views.
- Implement atomic petition counter updates using MongoDB $inc.
- Broadcast relevant petition and evidence updates through Pusher.
- Preserve compatible support messaging and community interaction features where required.
- Distinguish verified evidence, unverified submissions, and demonstration data.
- Do not fabricate evidence or present unverified allegations as established facts.

### Track B — Man Dan FC Crisis & Streak Tracker

- Implement the required football crisis and streak dashboard.
- Display the consecutive losing-streak counter.
- Implement dynamic relegation table deltas.
- Display high-cadence matchday fan reaction feeds.
- Synchronize relevant streak, ranking, and community updates in real time.
- Handle loading, empty, invalid, and stale data states.
- Clearly label simulated or seeded data when real data sources are unavailable.

### Integration Rules

- Both storylines must operate inside the same application.
- Reuse shared authentication, media uploads, feed infrastructure, navigation, and design components.
- Implement actual application functionality rather than static UI demonstrations.
- Persist required application data using the appropriate database.
- Do not introduce unrelated features outside the assignment scope.

## 8. Backend — Express 5, Mongoose 8 & Zod

- Define and commit API contracts before implementing backend handlers.
- Specify routes, request payloads, schemas, responses, errors, status codes, and authorization requirements.
- Use Express 5 native async/await error propagation.
- Implement centralized error-handling middleware.
- Use Mongoose 8 with async/await.
- Avoid obsolete error-first callbacks and duplicate database connections.
- Validate request bodies, route parameters, queries, and external responses.
- Return consistent structured errors without secrets or internal stack traces.
- Return HTTP 401 for missing or invalid authentication.
- Return HTTP 403 for authenticated users without required permissions.
- Use atomic $inc operations for petition counters and other applicable counters.
- Test concurrent updates and prevent lost writes.
- Implement idempotency for operations requiring duplicate protection.
- Configure appropriate indexes, including createdAt and clientRequestId where specified.
- Apply pagination and bounded query limits.
- Prevent unauthorized access to protected resources.
- Reuse validated service logic across API routes and agent tools.

## 9. Data & Persistence Layer

### MongoDB

- Use MongoDB 8 as the primary application database.
- Use Mongoose 8 for schema definitions and data access.
- Implement required Post, Reel, Streak, dossier, and related application collections.
- Store media references and metadata rather than binary media.
- Apply appropriate indexes and uniqueness constraints.
- Use atomic operations for concurrent counters.
- Use MongoDB Change Streams for required real-time updates.
- Close database watchers and connections correctly.
- Maintain clear ownership and authorization boundaries.

### PostgreSQL & Prisma

- Implement PostgreSQL and Prisma for relational requirements explicitly specified in the Bonus Homework.
- Use normalized relational models for applicable RBAC entities and moderation records.
- Define database constraints and relationships explicitly.
- Maintain an append-only moderation audit log with appropriate access restrictions.
- Prevent unauthorized audit record modification or deletion.
- Use migrations and reproducible seed data.
- Do not duplicate MongoDB data into PostgreSQL without a justified architectural requirement.
- Keep relational and document database responsibilities clearly separated.
- Follow the exact bonus requirements if they differ from these general rules.

## 10. Signed Direct Media Upload

- Use an assignment-supported provider: Cloudflare R2, AWS S3, or Cloudinary.
- Prefer Cloudflare R2 for the current implementation unless assignment requirements dictate otherwise.
- Keep normal media upload payloads out of the Node.js application server.
- Use short-lived presigned PUT URLs or provider-supported signed direct upload parameters.
- Verify Firebase Bearer tokens before issuing upload authorization.
- Define upload contracts covering:
  - Authorization.
  - Allowed media types.
  - Maximum file sizes.
  - Server-controlled object keys.
  - Signature expiry.
  - Upload responses.
  - Metadata persistence.
- Follow exact assignment-specified file limits and expiry values.
- Upload media directly from the browser to the selected provider.
- Use native browser FormData for multipart uploads.
- Never manually override multipart boundaries.
- For presigned PUT uploads, send the file body and required signed headers.
- Validate file metadata, ownership, and storage references server-side.
- Verify uploaded object existence and applicable constraints before publishing metadata.
- Prevent unauthorized object overwrite and access.
- Provide upload progress, cancellation, retry, pending, success, and failure states where required.
- Prevent duplicate submissions.
- Clean up temporary object URLs.
- Handle failed and abandoned uploads appropriately.
- Do not introduce Multer into the normal direct-upload path.
- If a separate multipart endpoint is explicitly required, use the assignment-specified secure Multer version after verifying its availability and security.

## 11. Advanced Security & Magic-Byte Validation

- Implement magic-byte file validation as required by Bonus A4.
- Never trust client-provided file.mimetype, filename extensions, or Content-Type headers alone.
- Validate actual file signatures against supported media formats.
- Reject malformed, mismatched, and unsupported media files.
- For explicitly required server-side multipart endpoints, inspect incoming buffers before accepting files.
- For direct-upload media, perform trusted post-upload content validation without routing complete media payloads through the application server.
- Use bounded signature inspection or provider-supported validation where appropriate.
- Prevent unvalidated media from becoming publicly accessible.
- Preserve the Capstone zero-RAM direct-upload architecture.
- Treat magic-byte validation as one security layer, not a complete malware detection mechanism.
- Apply file size restrictions and resource limits.
- Prevent unauthorized file access and object-key manipulation.
- Configure strict enterprise HTTP security headers:
  - Content-Security-Policy.
  - Strict-Transport-Security.
  - X-Content-Type-Options: nosniff.
  - Granular CORS origin allowlists.
- Configure HSTS preload directives for eligible production deployments.
- Do not enable production-only HTTPS policies in ways that break local development.
- Restrict CSP directives to required trusted origins.
- Avoid unnecessarily permissive CORS and CSP configurations.
- Verify actual security headers and rejected upload behavior.

## 12. Firebase Authentication & Authorization

- Use Firebase v10+ modular SDK.
- Prohibit Firebase v8 namespaced and compatibility APIs.
- Verify Bearer tokens server-side.
- Derive user identity from trusted token claims.
- Never trust client-supplied identity or role values.
- Enforce authorization for protected media, feeds, moderation, and agent operations.
- Apply role-based access control according to the assignment.
- Prevent privilege escalation and unauthorized resource access.
- Subscribe to authentication state with stable dependencies.
- Unsubscribe authentication listeners during cleanup.
- Never resubscribe on every keystroke or render.
- Handle expired tokens and unauthorized requests safely.
- Verify authenticated, unauthenticated, and insufficient-permission scenarios.

## 13. Real-Time Synchronization

- Use MongoDB Change Streams and Pusher for required real-time features.
- Apply immutable state deltas instead of unnecessary full-feed refetching.
- Synchronize posts, petition counts, streaks, fan reactions, and other assigned live data.
- Prevent duplicate posts and duplicate event processing using stable identifiers.
- Handle initial-fetch and live-event race conditions.
- Handle reconnects, stale responses, and subscription failures.
- Unbind listeners and unsubscribe channels during cleanup.
- Disconnect owned connections when their lifecycle ends.
- Prevent duplicate subscriptions under StrictMode.
- Reuse shared real-time infrastructure across both storylines.
- Verify the inherited 20+ message socket test if support chat remains in scope.
- Do not claim real-time functionality based only on simulated UI updates.

## 14. Browser-Native WebMCP

- Implement browser-side WebMCP separately from the external developer MCP server.
- Verify actual navigator.modelContext support and API signatures before implementation.
- Feature-detect WebMCP support.
- Keep the website usable in browsers without WebMCP support.
- Implement all assignment-required browser agent tools.
- Define tool names, descriptions, input schemas, outputs, permissions, and side effects.
- Use strict runtime validation for tool inputs.
- Reuse existing validated application logic.
- Mark read-only tools appropriately.
- Require explicit requestUserInteraction() consent before mutating operations.
- Present the proposed action and relevant inputs before requesting consent.
- Approved actions must execute exactly the intended mutation.
- Denied, missing, expired, or failed consent must cause zero mutations.
- Prevent prompt injection from bypassing consent and authorization.
- Clean up registered tools when their lifecycle ends.
- Prevent duplicate registrations and stale state.
- Implement structured agent discovery through public/llms.txt.
- Implement robots.txt and additional discovery requirements where specified.
- Verify actual browser tool execution where the required environment is available.

## 15. Custom MCP Server v2

- Implement the external developer QA MCP server in packages/mcp-audit.
- Use @modelcontextprotocol/server v2 according to the assignment specifications.
- Follow the assignment-specified MCP protocol version.
- Verify installed SDK exports, signatures, and transport support.
- Use the required MCP transport and JSON-RPC contracts.
- Implement Origin validation and relevant transport security requirements.
- Implement all developer audit tools explicitly required by the Homework and Bonus slides.
- Include required environment leak detection, accessibility auditing, and QA capabilities.
- Define each tool's:
  - Name and purpose.
  - Input schema.
  - Structured output.
  - Errors.
  - Permissions.
  - Side effects.
- Validate tool inputs with Zod.
- Reuse existing validated application logic.
- Apply least privilege and bounded input/output sizes.
- Keep credentials and sensitive configuration out of tool results.
- Treat tool results, repository content, webpages, and user input as untrusted data.
- Restrict filesystem access to authorized project locations.
- Prevent path traversal and unauthorized file modifications.
- Test valid calls, malformed inputs, unauthorized calls, and tool failures.
- Do not treat browser-native WebMCP as a replacement for the custom MCP server.

## 16. ToolLoopAgent & Self-Healing QA

- Implement the assignment-required developer QA agent using ToolLoopAgent.
- Verify the installed AI SDK API before implementation.
- Use the Homework-specified stopWhen termination predicate and maximum step count.
- Apply the 15-step limit where specified by the Homework instructions.
- Never allow unbounded autonomous agent loops.
- Define allowed tools, termination behavior, resource limits, and error handling.
- Integrate the custom MCP audit tools with the developer QA workflow.
- Support the required audit, diagnosis, correction proposal, and verification workflow.
- Require explicit toolApproval before mutating operations such as applyPatch.
- Present proposed changes and relevant inputs before approval.
- Denied, expired, missing, or failed approval must cause zero mutations.
- Approved actions must execute only the intended mutation.
- Prevent duplicate execution and unsafe retries.
- Never allow prompt injection to bypass approval or authorization.
- Restrict agent operations to authorized project and test environments.
- Do not grant unrestricted shell, filesystem, browser, or production access.
- Verify loop termination, tool failures, approval, denial, and unauthorized operations.
- Never allow the agent to silently modify production data or deploy unapproved changes.

## 17. Browser QA & Developer Verification

- Use Playwright MCP for assignment-required browser-agent workflows.
- Distinguish Playwright MCP from automated Playwright E2E testing.
- Use Chrome DevTools MCP for required performance and browser telemetry inspection.
- Verify actual browser behavior rather than relying on generated descriptions.
- Inspect:
  - Browser Console.
  - Network requests and failures.
  - CORS behavior.
  - Accessibility tree.
  - Keyboard interaction.
  - Responsive layouts.
  - Media and real-time workflows.
  - Core Web Vitals.
- Restrict browser-agent operations to authorized environments.
- Verify required user journeys and failure scenarios.
- Do not claim MCP-based verification when the required MCP tools are unavailable.
- Report blockers and alternative verification methods separately.
- Never fabricate browser snapshots, screenshots, or test evidence.

## 18. Frontend Performance & AI Streaming

- Optimize frontend rendering and interaction responsiveness.
- Preserve smooth Handcam Reels playback targeting 60fps.
- Avoid unnecessary component rerenders and expensive synchronous operations.
- Use appropriate media loading and playback lifecycle management.
- Clean up observers, event listeners, timers, and object URLs.
- Implement assignment-required AI token streaming.
- Batch rapid token updates using requestAnimationFrame or React startTransition where appropriate.
- Avoid high-frequency micro-setState calls during streaming.
- Maintain responsive user interaction during active AI generation.
- Preserve token ordering and final response correctness.
- Handle streaming cancellation, errors, and component unmounting.
- Monitor LCP, INP, and CLS.
- Target good Core Web Vitals:
  - LCP <= 2.5 seconds.
  - INP <= 200 milliseconds.
  - CLS <= 0.1.
- Follow stricter assignment-specific performance thresholds where provided.
- Verify performance using actual measurements.
- Distinguish laboratory measurements from real-user monitoring.
- Do not claim 60fps playback or good Core Web Vitals without supporting evidence.

## 19. Observability & Sentry

- Integrate Sentry as required by Homework 3 and the Capstone.
- Configure React error boundaries.
- Capture relevant frontend and backend errors.
- Integrate Core Web Vitals telemetry.
- Configure environment and release identification.
- Distinguish development, staging, and production events.
- Prevent credentials, authentication tokens, signed URLs, and sensitive user data from entering telemetry.
- Configure appropriate data filtering and sampling.
- Verify error capture using controlled test events.
- Verify telemetry delivery to the configured Sentry project.
- Do not present mocked telemetry as actual production monitoring.
- Do not introduce unnecessary observability infrastructure beyond the assignment requirements.

## 20. Configuration & Security Governance

- Keep real .env files and secret-bearing variants git-ignored.
- Commit only safe .env.example templates.
- Never expose MongoDB credentials, PostgreSQL credentials, Firebase service-account credentials, Pusher secrets, storage signing keys, or AI API keys.
- Use VITE_* only for intentionally public configuration.
- Never log authentication tokens or sensitive signed URLs.
- Validate required environment configuration during startup.
- Remove dead Heroku URLs and deprecated storage dependencies.
- Inspect staged files and client bundles for credential exposure.
- Apply least privilege across application services and agents.
- Validate and sanitize untrusted inputs.
- Prevent injection, unauthorized mutations, and resource abuse.
- Handle asynchronous errors explicitly.
- Prevent unhandled promise rejections.
- Apply assignment-required rate limits and resource restrictions.
- Never commit exposed API credentials.
- Never allow unvalidated mutating AI agent operations.
- Treat the Capstone mandatory security guardrails and automatic penalty conditions as release-blocking requirements.

## 21. AI Workflow — Contract → Fail Test → Implement → Refactor

### Step 1 — Contract

- Define interfaces, schemas, lifecycle ownership, acceptance criteria, and security boundaries.
- Define API and agent tool contracts before implementation.
- Commit API contracts before implementing backend handlers.

### Step 2 — Fail Test

- Write meaningful automated tests for required behavior.
- Confirm tests fail for the intended missing functionality.
- Use isolated fixtures and controlled test cases for defect-detection requirements.
- Do not deliberately introduce defects into working application code.

### Step 3 — Implement

- Implement the minimum complete solution satisfying the contract and acceptance criteria.
- Preserve existing working functionality.
- Reuse compatible components and services.
- Avoid unnecessary complexity.

### Step 4 — Refactor

- Improve readability, maintainability, and type safety.
- Remove duplicated logic.
- Preserve verified behavior.
- Rerun relevant automated and manual checks.

### Execution Rules

- Complete one meaningful WBS task at a time.
- Verify the task before committing and proceeding.
- Update task checkboxes only after successful verification.
- Do not skip required implementation or verification steps.
- Do not weaken acceptance criteria to mark tasks complete.

## 22. AI Governance & Failure Audit

- Maintain root AGENTS.md with repository-specific agent instructions.
- Document setup commands, coding rules, tool contracts, security boundaries, and operational limitations.
- Maintain TASK_DECOMPOSITION.md as the primary WBS.
- Maintain HOMEWORK_MAPPING.md to map Homework, Bonus, and Capstone requirements to implementation and verification evidence.
- Maintain root AI_FAILURE_AUDIT.md.

### Genuine AI Failure Recording

- Record only genuine AI-generated failures that occur naturally during development.
- Never intentionally generate incorrect code to create audit entries.
- Never deliberately break working functionality for documentation purposes.
- Never fabricate hallucinations, root causes, screenshots, test failures, or verification evidence.
- Record the following information for each genuine AI failure:
  - Original prompt or relevant instruction.
  - Actual incorrect AI-generated output.
  - Observed failure and impact.
  - Root cause.
  - Verified correction.
  - Regression test or verification evidence.
- Distinguish genuine AI failures from ordinary environment issues and intentional test fixtures.
- A failing test written during contract-first development is not automatically an AI failure.
- Controlled synthetic defects used to verify audit tools must remain isolated from production code.
- Synthetic defects must not be recorded as genuine AI failures.
- If no genuine AI failure occurs, keep the audit accurate and state that no genuine failures have been observed.
- Do not invent audit entries to satisfy a numerical target or grading expectation.

## 23. Automated Testing & CI/CD

- Configure package scripts for:
  - Development.
  - Type checking.
  - Linting.
  - Vitest unit tests.
  - Playwright E2E tests.
  - Production build.
- Run TypeScript strict compilation using tsc --noEmit for relevant projects.
- Use Vitest to verify schemas, pure logic, reducers, API behavior, and agent safety.
- Use Playwright E2E to verify required application workflows.
- Include authentication, media upload, real-time feeds, accessibility, and failure-state tests.
- Verify both storylines.
- Test authorization, malformed inputs, concurrent operations, and agent consent boundaries.
- Configure multi-stage GitHub Actions workflows.
- Install locked dependencies in CI.
- Run type checking, linting, Vitest, Playwright, and production build gates.
- Configure required status checks where repository permissions allow.
- Do not merge changes before mandatory CI checks pass.
- Do not disable, skip, or weaken failing tests merely to obtain green CI.
- Distinguish mocked tests from real provider integration tests.
- Keep the browser Console free of application errors and React warnings.
- Verify actual GitHub Actions execution before claiming CI success.

## 24. Git & Development Workflow

- Complete at least 10 substantive atomic commits according to the approved WBS.
- Follow assignment-specific commit requirements where provided.
- Use Conventional Commits.
- Commit meaningful implementation and verification milestones.
- Do not create artificial commits to inflate the commit count.
- Verify each task before committing and proceeding.
- Never commit secrets, node_modules, or unnecessary generated artifacts.
- Inspect git status and git diff --cached before committing.
- Inspect git log --graph --oneline --decorate before final delivery.
- Preserve existing user changes and working functionality.
- Do not overwrite unrelated files or perform destructive Git operations without authorization.
- On Windows PowerShell, use npm.cmd and npx.cmd for manual commands.
- Use portable npm commands in CI.
- Report actual completed work, verification results, blockers, and remaining issues.

## 25. Deployment & Production Readiness

- Deploy the integrated S3T Pulse application as required by the Capstone.
- Maintain a functional staging or production deployment.
- Use secure environment configuration.
- Configure production CORS, HTTPS, authentication, storage access, and security headers.
- Verify deployed frontend and backend connectivity.
- Verify real provider integrations using the deployed environment where possible.
- Verify Sentry monitoring and release configuration.
- Maintain reproducible setup and deployment instructions.
- Provide required portfolio documentation and architectural evidence.
- Do not claim production readiness based solely on a successful local build.
- Do not fabricate deployment URLs, CI results, or production verification evidence.
- Exclude Live Defense deliverables.

## 26. Capstone Execution Roadmap

### Milestone 1 — Core Foundations

- Establish the integrated monorepo.
- Configure React 19, Vite, TypeScript Strict Mode, and Zod.
- Configure React Router v7, Split Context, and shared accessible layouts.
- Establish authentication, API contracts, and database infrastructure.
- Reuse compatible functionality from Labs 1–6.

### Milestone 2 — Media & Feeds

- Implement signed direct media uploads.
- Integrate Handcam Reels and evidence dossiers.
- Implement atomic petition counters.
- Implement the Man Dan FC Crisis & Streak Tracker.
- Integrate Pusher and MongoDB Change Streams.
- Complete required application workflows.

### Milestone 3 — Dual-Agent Integration

- Implement browser-native WebMCP tools and consent gates.
- Implement the Custom MCP Server v2.
- Integrate ToolLoopAgent and self-healing QA workflows.
- Implement required Playwright MCP and Chrome DevTools MCP verification.
- Complete required Bonus Homework functionality.
- Maintain AGENTS.md and agent security contracts.

### Milestone 4 — CI/CD & Production Hardening

- Complete advanced security and magic-byte validation.
- Optimize AI streaming and frontend performance.
- Complete accessibility hardening.
- Configure GitHub Actions CI/CD.
- Integrate Sentry and Core Web Vitals monitoring.
- Deploy the integrated application.
- Complete final verification and documentation.
- Finalize AI_FAILURE_AUDIT.md using genuine failures only.

## 27. Final Verification Checklist

### Assignment Compliance

- [ ] Homework 1 completed and verified.
- [ ] Homework 2 completed and verified.
- [ ] Homework 3 completed and verified.
- [ ] Bonus A1 completed and verified.
- [ ] Bonus A2 completed and verified.
- [ ] Bonus A3 completed and verified.
- [ ] Bonus A4 completed and verified.
- [ ] S3T Pulse Capstone completed and verified.
- [ ] Both storylines integrated into one application.
- [ ] Required functionality from Labs 1–6 integrated.
- [ ] Live Defense excluded.

### Architecture & Type Safety

- [ ] Integrated monorepo structure verified.
- [ ] React 19 createRoot and StrictMode.
- [ ] TypeScript strict compilation passes.
- [ ] No explicit any annotations.
- [ ] Zod runtime validation verified.
- [ ] Shared architecture and routing verified.
- [ ] MongoDB and required PostgreSQL functionality verified.
- [ ] No prohibited legacy dependencies.

### Application Functionality

- [ ] Handcam POV Reels.
- [ ] Recoil Telemetry HUD.
- [ ] Evidence dossiers.
- [ ] Atomic petition counters.
- [ ] Man Dan FC losing-streak tracker.
- [ ] Dynamic relegation table deltas.
- [ ] Matchday fan reaction feeds.
- [ ] Required real-time synchronization.
- [ ] Authentication and authorization.
- [ ] Required data persistence.

### Media & Security

- [ ] Signed direct media upload works.
- [ ] Normal media payloads bypass backend RAM.
- [ ] Firebase Bearer authorization verified.
- [ ] Invalid media and unauthorized uploads rejected.
- [ ] Magic-byte validation verified.
- [ ] Strict CSP configured and verified.
- [ ] Production HSTS configured appropriately.
- [ ] X-Content-Type-Options: nosniff verified.
- [ ] Granular CORS allowlists verified.
- [ ] No exposed credentials or sensitive logs.
- [ ] No dead Heroku URLs.
- [ ] No gridfs-stream dependencies.
- [ ] No unauthorized agent mutations.

### Dual-Agent System

- [ ] Browser-native WebMCP tools verified.
- [ ] Explicit requestUserInteraction consent verified.
- [ ] Custom MCP Server v2 verified.
- [ ] Required developer audit tools verified.
- [ ] ToolLoopAgent termination predicates verified.
- [ ] Assignment-specified step limit verified.
- [ ] toolApproval mutation gates verified.
- [ ] Denied or failed approval causes zero mutations.
- [ ] Prompt-injection boundaries verified.
- [ ] Self-healing QA workflow verified.
- [ ] Agent discovery files completed.

### Automated Testing & CI/CD

- [ ] Type checking passes.
- [ ] Linting passes.
- [ ] Vitest unit tests pass.
- [ ] Playwright E2E tests pass.
- [ ] Production build succeeds.
- [ ] Actual GitHub Actions CI gates pass.
- [ ] Required Playwright MCP verification completed.
- [ ] Required Chrome DevTools MCP verification completed.

### Performance & Observability

- [ ] Smooth Handcam Reels playback verified.
- [ ] AI token-streaming batching verified.
- [ ] LCP measured and evaluated.
- [ ] INP measured and evaluated.
- [ ] CLS measured and evaluated.
- [ ] Sentry error capture verified.
- [ ] Core Web Vitals telemetry verified.
- [ ] Browser Console free of application errors.

### UI & Accessibility

- [ ] WCAG 2.2 AA requirements verified.
- [ ] Assignment-specified EAA requirements evaluated.
- [ ] Minimum 44x44 CSS pixel touch targets.
- [ ] Required contrast ratios verified.
- [ ] Lighthouse Accessibility >= 95.
- [ ] Lighthouse Accessibility 100/100 quality target.
- [ ] Lighthouse Best Practices 100/100 quality target.
- [ ] W3C Nu HTML Checker passes where applicable.
- [ ] Responsive layout at 375px.
- [ ] Responsive layout at 768px.
- [ ] Responsive layout at 1440px.
- [ ] No unintended horizontal scrolling.
- [ ] Keyboard navigation verified.
- [ ] Visible focus indicators.
- [ ] No keyboard navigation traps.
- [ ] Semantic HTML and accessible form controls.

### Documentation & Delivery

- [ ] AGENTS.md is complete and up to date.
- [ ] project-rules.md reflects the approved scope.
- [ ] TASK_DECOMPOSITION.md is up to date.
- [ ] HOMEWORK_MAPPING.md is complete.
- [ ] AI_FAILURE_AUDIT.md contains only genuine AI failures.
- [ ] At least 10 substantive commits.
- [ ] Required deployment verified.
- [ ] Portfolio documentation completed.
- [ ] All actual blockers and limitations documented.
- [ ] No fabricated implementation or verification evidence.

---

## Core Principle

Generate with AI.
Verify with Engineering.
Ship with Confidence.

Build one complete, secure, accessible, maintainable,
and production-oriented S3T Pulse platform.

Unify the knowledge from Labs 1–6 through verified
full-stack functionality, secure media architecture,
real-time synchronization, bounded dual-agent systems,
automated testing, and production observability.

Assignment requirements always take precedence
over general project rules when conflicts arise.

Never fabricate failures, verification evidence,
CI results, or implementation progress.