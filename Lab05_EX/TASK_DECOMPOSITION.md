# TASK_DECOMPOSITION.md
# WBS — Lab 5 Integrated Website

## Goal

Build one integrated website with Evidence, Reels, and Chat,
including Firebase Authentication, MongoDB/Pusher real-time updates,
and WebMCP.

Follow project-rules.md and the assignment slides.
Do not add homework or live defense tasks.

## General Rules

- Complete both functionality and related CSS in each step.
- Follow Contract → Fail Test → Implement → Refactor within each step.
- Commit API contracts before backend handlers; an additional documentation commit may be needed beyond the eight feature commits.
- Mark [x] only after verification passes; do not create empty commits.
- Update AI_FAILURE_AUDIT.md only for actual AI-generated errors; never deliberately introduce errors.
- Report blockers involving credentials, services, or browser support accurately.
- Use CSS Modules for a modern, consistent interface with clear typography,
  balanced spacing, light/dark themes, responsive layouts, and accessible controls.
## Workspace Setup

- Copy the existing Lab 4 project into `lab05-ex` as the foundation for Lab 5.
- Make all changes inside `lab05-ex`; keep the original Lab 4 project unchanged.
- Do not copy `node_modules`, `dist`, `.git`, or `.env` files containing secrets.
- Create `.env.example` files with placeholders and reinstall dependencies.
- Inspect and run the copied application before upgrading it.
- Preserve existing working features while implementing Lab 5 requirements.

---

## 1. Exercise 0.1 — App Shell, Pure Reducer & Split Context

- [x] Inspect/setup React 19 + Vite, Router v7, Express 5, Mongoose 8, and required scripts; define contracts and environment placeholders. Create AppProvider.jsx with a pure reducer and Split Context; complete the shared layout, Evidence/Reels/Chat navigation, theme toggle, and CSS foundation.
- [x] Verify reducer behavior, theme switching, routing, keyboard navigation, and Console output; ensure no reducer side effects or state mutation.
- [x] Commit: `feat: implement app shell and split contexts`

Verification: 449 client tests and 134 server unit tests passed; lint and production build passed. Chrome verified shell routing, dark/light theme, 404 recovery, keyboard focus/skip link, and 375/768/1440px layouts. React Profiler verifies that the dispatch-only consumer does not commit again on theme changes. Gallery/Deck browser checks mock an unavailable API; live database integration and CLS = 0 remain unverified.

## 2. Exercise 0.2 — Evidence Grid & Pagination

- [ ] Complete EvidenceGrid.jsx with evidence cards, pagination derived directly during render, stable keys, and loading/empty/error states. Style the responsive grid/container queries, pagination controls, and minimum 44×44px touch targets.
- [ ] Verify page boundaries, empty/shrinking datasets, and keyboard interaction; use the Profiler to confirm ThemeToggle does not re-render when changing pages. Complete Sprint 1.
- [ ] Commit: `feat: implement evidence grid and derived pagination`

## 3. Exercise 1.1 — Vertical Video Reels

- [ ] Complete ReelCard.jsx and the vertical feed CSS using 100dvh, scroll snapping, and object-fit: cover. Use IntersectionObserver with a 0.75 threshold for automatic playback/pause; provide play/pause and mute controls, handle playback rejection, and implement cleanup.
- [ ] Verify rapid scrolling pauses off-screen videos, observers are cleaned up on unmount, controls are accessible, and performance targets 60fps.
- [ ] Commit: `feat: implement vertical video reels`

## 4. Exercise 1.2 — Atomic Endorsement Counter

- [ ] Complete the Reel schema and PATCH /api/v2/reels/:id/endorse using a numeric counter and atomic $inc. Connect the endorsement button to the real API; style pending/error feedback and handle invalid IDs/404 responses.
- [ ] Verify the counter persists after refresh and N successful concurrent requests increase it by exactly N; prevent stale responses from overwriting newer counter values. Complete Sprint 2.
- [ ] Commit: `feat: implement atomic reel endorsements`

## 5. Exercise 2.1 — Firebase Auth & Chat Client

- [ ] Integrate Firebase v10+ modular login/logout and useRealtimeRoom.js. Complete the room selector, message list, composer, and authentication/connection states with their CSS; clean up subscriptions, abort obsolete fetches, and deduplicate messages by _id.
- [ ] Verify authentication, client lifecycle, and room switching; receiving messages must not recreate the connection. If the backend is not ready, use contract tests and explicitly leave real end-to-end verification for Step 6.
- [ ] Commit: `feat: implement authenticated realtime chat client`

## 6. Exercise 2.2 — Message API & Change Streams

- [ ] Complete the Message schema, history/send APIs, and Firebase token verification; derive identity/role from trusted sources. Integrate MongoDB Change Streams → Pusher → chat client; handle stream errors, cleanup, and history/live-event race conditions.
- [ ] Verify two sessions receive messages without refreshing; rapid room switching under Slow 3G must not mix messages. Confirm exactly one active application WebSocket across 20+ messages, with no duplicates or connection leaks.
- [ ] Commit: `feat: implement verified messaging and change streams`

## 7. Exercise 3.1 — WebMCP Evidence Search

- [ ] Verify the supported WebMCP API; create useEvidenceMcp.js to register the read-only searchEvidenceClips tool, search by player, and return structured results from current data. Include feature detection and registration cleanup.
- [ ] Verify correct search results, no stale state, duplicate registrations, or mutations; keep the website fully usable when the browser does not support WebMCP.
- [ ] Commit: `feat: expose evidence search through webmcp`

## 8. Exercise 3.2 — Human Consent & Final Polish

- [ ] Complete sendSupportMessage: verify the requestUserInteraction() API, require explicit consent before mutation, and reuse existing authentication, validation, and messaging APIs. Add public/llms.txt and accessible consent UI styling where needed; complete Sprint 3 integration.
- [ ] Verify approval sends exactly one message, denial/interaction failure causes no mutation, and tool registrations are cleaned up correctly.
- [ ] Complete final website verification:
  - Responsive at **375 / 768 / 1440px**, in both light/dark themes; **no unintended horizontal scrolling**, overlapping content, or clipped text.
  - Verify keyboard access, focus indicators, labels, contrast, Accessibility Tree, live announcements, and reduced-motion support.
  - **W3C Nu Checker clean** for rendered HTML.
  - **Lighthouse Accessibility 100/100 + Best Practices 100/100** on the main routes.
  - Lint, tests, production build, and preview pass; Console is clean and no secrets are exposed.
  - Update README and the AI audit only when actual AI failures occurred; inspect Git history and save real verification results.
- [ ] Commit: `feat: complete consent based agent messaging and final polish`
