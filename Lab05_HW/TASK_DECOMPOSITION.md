# TASK_DECOMPOSITION — Lab 5 Homework

## 0. Execution Rules

- Build Homework 1, 2, and 3 as one integrated full-stack web application.
- Follow project-rules.md and Lab 5 specifications.
- Reuse existing working functionality where applicable.
- Follow Contract → Fail Test → Implement → Refactor for each task.
- Complete and verify each task before marking it [x] and committing.
- Use a clean, modern, visually consistent, responsive UI.
- Record only genuine AI failures in AI_FAILURE_AUDIT.md, including the failure prompt, root cause, corrected diff, and verification evidence.
- Never intentionally introduce bugs or fabricate failures or test results.
- Do not implement unrelated features or live defense tasks.

## 1. Project Setup & API Contracts

- [x] Inspect the existing application and Console. Configure React 19 + Vite, React Router v7, Express 5, Mongoose 8, Firebase v10+, MongoDB, and Pusher. Define API, state, event, and WebMCP contracts, including validation, responses, errors, and lifecycle ownership. Configure .env.example, .gitignore, CORS, and project scripts.
- [x] Verify application startup, dependency compatibility, environment configuration, and secret protection.
- [x] Commit: `chore: setup homework project and define application contracts`

Verification: backend 5/5 and frontend 4/4 tests passed; ESLint and production build passed. Local MongoDB replica set lab05hw-rs on port 27018 verified with a committed transaction and Change Stream event. Both servers ran together; Chrome verified the connected page at 375/768/1440px without Console errors/warnings or horizontal overflow. Environment files and local database data are Git-ignored. No screenshots were created.

## 2. Shared Architecture & Modern UI

- [ ] Implement AppProvider.jsx with pure useReducer, Split State/Dispatch Context, and isolated state domains where needed. Create shared responsive navigation, theme toggle, lazy-loaded routes, loading states, and accessible 404 handling. Integrate Evidence Reels, AI Copilot, and Community Chat into one consistent, modern interface using CSS Modules.
- [ ] Verify reducer purity, immutable transitions, routing, theme switching, keyboard navigation, and context render isolation with React Profiler.
- [ ] Commit: `feat: implement shared architecture and modern application layout`

## 3. Homework 1 — Evidence Data & Filtering

- [ ] Implement the EvidenceReel Mongoose model, required indexes, evidence listing and telemetry APIs, and EvidenceGrid. Prepare source-backed Himass/TanVuu evidence, tournament stages, ban timeline, and telemetry metadata. Implement player/stage filtering and zero-effect derived pagination using stable _id keys and AbortController for obsolete requests.
- [ ] Verify API validation, data provenance, filtering, pagination boundaries, empty states, shrinking datasets, and request cancellation. Clearly label any simulated or unverified telemetry.
- [ ] Commit: `feat: implement evidence data and derived filtering`

## 4. Homework 1 — Vertical Reels & Telemetry HUD

- [ ] Complete ReelCard.jsx and RecoilTelemetryHud.jsx with 100dvh vertical scroll snapping, object-fit: cover, IntersectionObserver threshold 0.75, guarded video.play().catch(), and accessible playback/mute controls. Display fps, verticalRecoilDeg, syncOffsetMs, regional variance, and NOMINAL/MARGINAL/DESYNC statuses. Implement CSS @keyframes marquee, translate3d, and reduced-motion support.
- [ ] Verify playback, off-screen pausing, observer cleanup, telemetry thresholds, stable layouts, accessible controls, and smooth 60fps-target interaction.
- [ ] Commit: `feat: implement vertical reels and recoil telemetry hud`

## 5. Homework 1 — Idempotent Atomic Endorsements

- [ ] Implement AppealSignature with the compound unique index { reelId, voterHash }. Complete PATCH /api/v2/reels/:id/endorse and POST /api/v2/reels/:id/signatures through shared endorsement logic. Derive voter identity on the server, use atomic $inc, and protect signature insertion and counter updates with a database transaction. Integrate endorsement controls and pending/error feedback.
- [ ] Verify concurrent endorsements, duplicate requests returning HTTP 409 on E11000, exact counter increments, transaction rollback, and persistence after refresh.
- [ ] Commit: `feat: implement idempotent atomic reel endorsements`

## 6. Homework 3 — Firebase Authentication & Message API

- [ ] Implement Firebase v10+ modular Google OAuth, authentication state handling, login/logout, and listener cleanup. Create verifyFirebaseToken.js, Message schema, room validation, and message history/send APIs. Support Community Appeal Hub and Hen Ho Nhung Khong Yeu rooms. Derive user identity from verified tokens and reject unauthorized operations.
- [ ] Verify authentication flows, HTTP 401 for missing/invalid tokens, payload validation, room isolation, message persistence, and server-side identity protection.
- [ ] Commit: `feat: implement firebase authentication and protected messaging`

## 7. Homework 3 — Multi-Room Real-Time Chat

- [ ] Implement MongoDB Change Streams → Pusher → useRealtimeRoom.js → reducer updates. Complete the chat workspace, room selector, message history, composer, connection states, and adaptive drawer using CSS @container at 600px. Handle deduplication, history/live-event races, AbortController, stream recovery, and subscription cleanup. Keep hook dependencies restricted to roomId and dispatch as required.
- [ ] Verify live updates across two sessions, exactly one active WebSocket across 20+ messages, rapid room switching under Slow 3G, no duplicate messages, and complete cleanup on unmount.
- [ ] Commit: `feat: implement leak-free multi-room realtime chat`

## 8. Homework 2 — WebMCP Read-Only Tools

- [ ] Implement the browser-native WebMCP registry with queryEvidenceTelemetry and compareBanTimeline using readOnlyHint: true, strict input schemas, structured outputs, validated evidence APIs, and 100 requests/minute rate limiting. Integrate an accessible human-facing evidence analysis interface. Feature-detect navigator.modelContext and clean up tool registrations on unmount.
- [ ] Verify tool outputs, timeline comparisons, malformed input rejection, rate limits, registration cleanup, and unsupported-browser fallback.
- [ ] Commit: `feat: implement readonly webmcp evidence toolkit`

## 9. Homework 2 — Agentic Consent & Discovery

- [ ] Implement draftCommunityAppeal with readOnlyHint: false, strict JSON/Zod validation, and explicit client.requestUserInteraction() consent before staging the appeal. Reuse validated application logic and authentication. Enforce prompt-injection boundaries, input sanitization, and zero silent mutations. Add public/llms.txt and robots.txt with endpoint discovery and agent safety policies.
- [ ] Verify approved consent executes exactly one intended mutation, denied/failed consent causes zero mutations, unauthorized requests are rejected, untrusted chat content cannot trigger unauthorized actions, and tool registrations are cleaned up.
- [ ] Commit: `feat: implement consent-based agent actions and discovery policies`

## 10. Final QA, Production Deployment & Delivery

- [ ] Lighthouse Accessibility: 100/100.
- [ ] Lighthouse Best Practices: 100/100.
- [ ] W3C Nu HTML Checker: clean rendered HTML.
- [ ] Responsive layouts: 375px / 768px / 1440px.
- [ ] No unintended horizontal scrolling.
- [ ] WCAG 2.2 AA: semantic HTML, accessible names, visible focus, minimum 44×44px touch targets, and minimum 4.5:1 text contrast.
- [ ] Keyboard navigation using Tab, Shift+Tab, Enter, and Space.
- [ ] Accessibility Tree and reduced-motion verification.
- [ ] Console clean: no application errors, React warnings, or unhandled promise rejections.
- [ ] Verify Split Context, reducer purity, derived pagination, and stable keys.
- [ ] Verify reels performance, telemetry HUD, and observer cleanup.
- [ ] Verify concurrent endorsements and duplicate-signature protection.
- [ ] Verify Firebase authentication, Change Streams, single WebSocket, room isolation, and request cancellation.
- [ ] Verify all three Homework WebMCP tools, consent gates, registration cleanup, and browser fallback.
- [ ] Run lint, automated tests, and production build successfully.
- [ ] Review AI_FAILURE_AUDIT.md and retain only genuine documented failures.
- [ ] Inspect Git status, staged changes, commit history, and secret protection.
- [ ] Deploy the full-stack application and verify production functionality.
- [ ] Complete README, setup instructions, deployed URL, repository link, demo, and two-column code contract references for Slides 30–32.
- [ ] Commit: `chore: finalize quality checks deployment and documentation`
