# Project Rules — Lab 5

## 1. Assignment Compliance & Priorities

- Follow Lab 5 specifications and acceptance criteria.
- When these rules conflict with the provided Lab 5 slides or assignment instructions, prioritize the Lab 5 requirements.
- Build on the existing Lab 4 application while preserving working features.
- Implement only the exercise, sprint, or homework explicitly requested.
- Complete required functionality before optional enhancements.
- Write simple, readable, reusable, and maintainable code.
- Avoid duplicated logic, unnecessary abstractions, and unrelated features.
- Never mark a task complete without verification.

### Curriculum Priorities

**Tier 1 — Core / Graded**

- Pure `useReducer` and Split Context.
- Zero-effect derived pagination.
- Vertical reels using `IntersectionObserver`.
- Mongoose 8 atomic `$inc` and MongoDB Change Streams.
- Leak-free WebSockets and Firebase v10+.
- WebMCP `registerTool` integration.

**Tier 2 — Awareness**

- CSS `@container` queries.
- Viewport units such as `100dvh` and responsive `clamp()`.
- Accessible `prefers-reduced-motion` support.
- Agent metadata in `public/llms.txt`.
- AI crawler guidance through `robots.txt`.

Implement Tier 2 features when relevant to the requested task or explicitly required.

**Tier 3 — Retired / Deferred**

- Do not introduce MUI v4, `react-ticker`, Firebase v8, or styled-components.
- Do not use Mongoose callback APIs.
- Defer Redis Pub/Sub multi-node architecture and server-side MCP implementations unless explicitly requested.

## 2. React 19 & Component Architecture

- Use React 19 + Vite, `createRoot()`, `<StrictMode>`, and the Automatic JSX Runtime.
- Before feature work, run the existing application and inspect the Console.
- Use pure functional components and React Hooks.
- Use props destructuring, ES6 default parameters, and `children` composition where appropriate.
- Keep rendering declarative and free of side effects.
- Use `type="button"` for non-submit buttons.
- Separate components, hooks, reducers, contexts, and utilities when it improves clarity.
- Preserve existing routing and form functionality inherited from Lab 4 unless the requested task changes it.

### Pure Reducer Requirements

- Use `useReducer` for shared application state and coordinated state transitions required by Lab 5.
- Keep reducers pure, deterministic, and immutable.
- Define explicit action types and payload contracts.
- Never perform requests, subscriptions, DOM updates, storage writes, or other side effects inside reducers.
- Never generate timestamps, random values, or IDs inside reducers; pass them through action payloads.
- Initialize arrays as arrays and objects with the correct state shape.
- Keep local UI state local when it does not belong in shared reducer state.

### Split Context Requirements

- Replace monolithic shared context with decoupled providers.
- Separate state and dispatch contexts.
- Separate unrelated domains when needed so real-time updates do not unnecessarily re-render form inputs.
- Keep provider values and action interfaces stable where appropriate.
- Verify render behavior with React DevTools or the Profiler.
- Do not assume that splitting state and dispatch alone prevents every consumer re-render; verify the actual component boundaries.

## 3. Derived State & Effect Discipline

- Compute derived values synchronously during render.
- Derive validation errors, validity, pagination totals, and visible items from source state.
- Use `useMemo` only when computation cost or reference stability justifies it.
- Never synchronize derived state through `useEffect`.
- Do not store `visibleItems`, `totalPages`, or equivalent values as redundant state.
- Do not use an effect solely to slice an existing array.

### Pagination

- Keep only source data and necessary controls such as page and page size in state.
- Derive `totalPages`, slice boundaries, and visible items during render.
- Define behavior for empty data, invalid page values, page-size changes, and data shrinkage.
- Keep page transitions valid through explicit event handling or reducer transitions.
- Do not call state setters during render.

### Legitimate Effects

- Use effects for synchronization with external systems:
  - Network requests.
  - WebSocket and real-time subscriptions.
  - `IntersectionObserver`.
  - Media playback.
  - Theme synchronization.
  - WebMCP registration.
- Include complete dependencies and the required cleanup.
- Do not suppress dependency warnings to hide incorrect lifecycle behavior.
- DOM synchronization such as updating the document theme is allowed inside an appropriate effect.
- Do not manipulate DOM nodes to replace React rendering.

## 4. Routing — React Router v7

- Import routing APIs from `react-router`.
- Use `<Routes>` and `<Route element={<Component />}>`.
- Use nested routes and shared layouts with `<Outlet />`.
- Use `index` routes for defaults.
- Use `NavLink` with `className={({ isActive }) => ...}`.
- Read dynamic parameters with `useParams()`.
- Validate route parameters and render an accessible 404 state for invalid IDs.
- Lazy-load route-level components with `React.lazy()` and `<Suspense>`.
- Skeletons must reserve final content space, target CLS = 0, and include `aria-busy="true"` and `aria-live="polite"`.
- Preserve working Lab 4 routes unless the assignment requires changes.

**Prohibited:** `<Switch>`, `<Redirect>`, `exact`, and `activeClassName`.

## 5. Semantic HTML, Accessibility & Responsive UI

- Treat semantic HTML as the foundation, CSS as presentation, and JavaScript as behavior.
- Target WCAG 2.2 Level AA and Lighthouse Accessibility 100/100.
- Enforce Zero Div-Soup through appropriate semantic elements.
- Use landmarks, logical headings, native lists, and description lists correctly.
- Use React Fragments instead of unnecessary wrappers.
- Give every form control an accessible name.
- Use `<label htmlFor>` and `useId()` for stable bindings.
- Associate validation feedback with `aria-invalid` and `aria-describedby`.
- Provide keyboard access, visible focus indicators, and accessible non-blocking feedback.
- Use native CSS Grid, Flexbox, and media queries for responsive layouts.
- Verify layouts from 375px to 1440px without unintended horizontal scrolling.
- Respect `prefers-reduced-motion` for animations, marquees, and scrolling effects.
- Use `100dvh`, `clamp()`, or container queries when relevant.
- Validate rendered HTML with the W3C Nu HTML Checker when applicable.
- Inspect the Accessibility Tree and perform manual keyboard checks.
- Never use `dangerouslySetInnerHTML` for external or user-provided content.

## 6. Short-Video Reels & Media

- Implement vertical reels with native CSS scroll snapping.
- Use `object-fit: cover`; do not stretch video with `object-fit: fill`.
- Use `IntersectionObserver` to identify the active or sufficiently visible reel.
- Play or pause media according to visibility and the assignment contract.
- Handle rejected `video.play()` promises.
- Disconnect observers and clean up media effects when components unmount or observed elements change.
- Avoid unnecessary React state updates on every scroll event.
- Target smooth 60fps interaction and verify performance.
- Provide accessible media controls and labels.
- Respect reduced-motion preferences and provide a usable paused state.
- Use native CSS for marquee effects when required; do not add `react-ticker`.

## 7. Forms & State Integrity

- Preserve zero-effect validation from Lab 4.
- Compute errors and validity in a single render pass.
- Do not create form-validation effect waterfalls.
- Share form state only where necessary through appropriately separated contexts.
- Ensure incoming live data does not unnecessarily re-render unrelated inputs.
- Treat all state as immutable.
- Use spread, `map()`, `filter()`, or other non-mutating operations.
- Use stable, unique sibling keys.
- Never use array indexes as keys for dynamic lists.
- Use keyed `<Fragment>` elements for grouped `<dl>` content.
- Keep state transitions deterministic and explicit.

## 8. Backend — Express, Mongoose 8 & MongoDB

- Define and commit the API contract before writing handlers.
- Specify routes, payloads, validation, responses, errors, and status codes.
- Use Express and Mongoose 8 with async/await.
- Use `.exec()` for Mongoose queries where applicable.
- Do not use callback-style Mongoose APIs.
- Enable CORS with `cors()`.
- Validate every POST payload on the server.
- Keep client and server validation rules consistent.
- Return consistent error responses without stack traces or secrets.
- Handle expected validation, not-found, connection, and database errors.

### Atomic Counters

- Store likes and other counters as numeric fields.
- Use MongoDB atomic `$inc` operations for counter updates.
- Do not read a counter, increment it in application memory, and save it back.
- Define valid increment operations and any lower-bound constraints in the contract.
- Verify counter correctness under concurrent requests.

### MongoDB Change Streams

- Use Change Streams for live database updates required by the assignment.
- Verify that the MongoDB deployment supports Change Streams.
- Define how change events map to client events and reducer actions.
- Close watchers during shutdown or when their owning lifecycle ends.
- Handle stream errors without unhandled rejections.
- Avoid creating a separate database watcher for every HTTP request.
- Do not introduce polling as a substitute for required push updates.

## 9. Real-Time Connections & Cleanup

- Use push-based real-time updates for the required features.
- Encapsulate connection lifecycle in a dedicated hook or service.
- Scope room subscriptions to the active room.
- Use stable dependencies so message updates do not recreate the connection.
- Do not depend on `messages` merely to append incoming messages.
- Dispatch incoming events to the reducer using the defined event contract.

### Mandatory Connection Contract

- Maintain exactly one active application socket connection during the required 20+ message test.
- React StrictMode setup-cleanup-setup must not leave duplicate active connections.
- Changing rooms must remove the old subscription and establish the correct new subscription.
- Unmounting must remove listeners, unsubscribe channels, and disconnect the connection when owned by that lifecycle.
- Use the relevant SDK cleanup APIs, including `disconnect()` when appropriate.
- Prevent duplicate handlers and duplicate message insertion.
- Define message IDs and deduplication behavior.
- Verify that live updates arrive without manual refresh.

### HTTP Requests

- Cancel obsolete requests with `AbortController`.
- Pass `signal` to `fetch`.
- Abort during cleanup.
- Ignore expected `AbortError` failures and handle other errors.
- Do not use `didCancel` boolean flags.
- Test rapid room or channel switching under Slow 3G.
- Distinguish HTTP cancellation from WebSocket subscription cleanup; verify both.

## 10. Firebase Authentication

- Use Firebase v10+ with the modular SDK.
- Do not use Firebase v8 namespaced or compatibility APIs.
- Read Firebase configuration from appropriate environment variables.
- Subscribe to authentication state only where required.
- Unsubscribe authentication listeners during cleanup.
- Handle authentication loading, success, signed-out, and error states.
- Verify authentication and authorization on the server for protected operations.
- Do not trust client-provided identity fields alone.
- Implement only the authentication flows required by the current assignment.

## 11. WebMCP & Agentic Web

- Implement the client-side WebMCP integration required by the assignment.
- Use `navigator.modelContext.registerTool()` according to the provided WebMCP contract.
- Feature-detect WebMCP support before registration.
- Keep the ordinary human UI usable when WebMCP is unavailable.
- Define tool names, descriptions, input schemas, validation, outputs, and errors before implementation.
- Expose structured operations that reuse the application's validated business logic.
- Do not bypass server validation, authentication, or authorization.

### Mandatory Human Consent

- Every mutating AI WebMCP tool must request explicit human consent through `client.requestUserInteraction()`.
- Obtain consent before the mutation executes.
- If consent is declined or interaction fails, do not perform the mutation.
- Clearly present the action and relevant input to the user.
- Verify that rejected consent leaves application and database state unchanged.

### Registration Lifecycle

- Keep tool registration stable and avoid duplicate registration.
- Clean up registrations using the supported WebMCP API when their owning lifecycle ends.
- Verify actual API signatures against assignment materials and the supported implementation before coding.
- Do not invent WebMCP methods or silently replace required APIs with custom substitutes.
- Document browser/API support limitations accurately.
- Defer server-side MCP implementations unless explicitly requested.

## 12. Configuration & Secrets

- Read configuration from environment variables.
- Keep server secrets in git-ignored `server/.env`.
- Commit only safe `.env.example` templates with placeholders.
- Never commit MongoDB credentials, Pusher secrets, service-account credentials, or private API tokens.
- Use `VITE_*` variables only for values intended to be public in the client bundle.
- Never place a private secret in a `VITE_*` variable.
- Distinguish public Firebase/Pusher client configuration from server credentials.
- Do not print secrets in logs, screenshots, test evidence, or error responses.
- Verify staged files and tracked configuration before committing.

## 13. JavaScript & Prohibited Practices

- Use `const` and `let`; never `var`.
- Use React event handlers.
- Use `keydown` and `event.key` for custom keyboard interactions.
- Handle asynchronous errors explicitly.
- Every fetch promise chain must have error handling.
- Async handlers and asynchronous effect work must use appropriate `try/catch`.
- Do not leave unhandled promise rejections.
- Treat external data, user input, and agent input as untrusted.
- Use `className` in JSX.
- Verify theme toggle logic against the intended theme rather than copying inverted legacy behavior.

**Prohibited:**

- `ReactDOM.render()`.
- Class components.
- `Component.defaultProps`.
- Direct state mutation.
- Side effects inside reducers or rendering.
- Redundant effects for derived state.
- `keypress` and `keyCode`.
- Inline HTML event attributes.
- `didCancel` flags.
- `window.alert()`.
- `react-media`.
- `typeface-roboto`.
- Material-UI v4 / `@material-ui/core`.
- `react-ticker`.
- Firebase v8 APIs.
- styled-components.
- Callback-style Mongoose APIs.
- String fields for numeric counters.

## 14. AI Workflow — Strict Contract-First Loop

Follow this loop for each focused task:

1. **[Contract]**
   - Define props, state, actions, context boundaries, routes, payloads, responses, errors, and lifecycle ownership as applicable.
   - For real-time work, define events, subscriptions, cleanup, and deduplication.
   - For WebMCP, define schemas, permissions, consent, and failure behavior.
   - Commit the API contract before backend handler code.

2. **[Fail Test]**
   - Write a meaningful automated test that fails for the intended missing behavior.
   - Confirm that it fails for the expected reason.

3. **[Implement]**
   - Write the minimum implementation needed to satisfy the contract and test.
   - Preserve working functionality.

4. **[Refactor]**
   - Improve readability and remove duplication.
   - Keep tests green and repeat relevant verification.

### Work Breakdown

- Maintain `TASK_DECOMPOSITION.md`.
- Break exercises, sprints, and homework into small, reviewable tasks.
- Do not ask AI to generate an entire sprint in one prompt.
- Record dependencies, acceptance criteria, and verification for each task.
- Maintain `AI_FAILURE_AUDIT.md`.
- Record actual AI failures, hallucinated APIs, impure reducers, redundant effects, lifecycle leaks, and the engineering checks used to fix them.
- Include available test or DevTools evidence.
- Do not fabricate failures, test results, or screenshots.
- Understand all generated code and be able to explain or modify it during live defense and an injected-bug exercise.

## 15. Git & Delivery

- Use atomic commits with one focused, verified scope per commit.
- Use Conventional Commits such as `init`, `docs`, `feat`, `test`, `fix`, and `refactor`.
- Follow assignment-specific commit messages when provided.
- Do not treat the old Lab 4 required commit list as the Lab 5 submission contract.
- Separate API contracts, backend handlers, hooks, UI, and tests into coherent scopes.
- Never commit secrets or generated dependency folders.
- Before submission, inspect:
  - `git status`
  - `git diff --cached`
  - `git log --graph --oneline --decorate`
- Report completed tasks, verification results, and remaining issues accurately.

## 16. Testing & Mandatory Verification

### Architecture & State

- Test reducer transitions, immutability, and deterministic behavior.
- Verify Split Context boundaries and unrelated input render behavior.
- Verify derived pagination without redundant effects.
- Test empty data, page boundaries, page-size changes, and shrinking datasets.

### Media

- Verify vertical scroll snapping and responsive reel dimensions.
- Verify observer-driven playback and off-screen pausing.
- Verify observer cleanup and handled playback failures.
- Inspect performance against the 60fps target.

### Backend & Real-Time

- Test validation parity and consistent API errors.
- Verify atomic counter behavior under concurrent requests.
- Verify Change Stream events update the UI without refresh.
- Send at least 20 chat messages and confirm exactly one active application socket connection.
- Verify room switching, unmount cleanup, and absence of duplicate listeners.
- Under Slow 3G, rapidly switch rooms/channels and verify obsolete HTTP requests are cancelled.
- Verify old real-time subscriptions are removed.

### Authentication & WebMCP

- Verify Firebase authentication state and listener cleanup.
- Verify supported WebMCP tool registration.
- Verify unsupported-browser fallback.
- Verify every mutating tool requests explicit human consent.
- Verify denied consent produces no mutation.
- Verify malformed tool inputs and unauthorized operations are rejected.

### UI & Quality

- Verify keyboard interaction, accessible names, focus indicators, and status feedback.
- Inspect semantic HTML and the Accessibility Tree.
- Verify responsive layouts from 375px to 1440px without unintended horizontal scrolling.
- Run Lighthouse Accessibility and Best Practices; target 100/100.
- Perform manual WCAG 2.2 AA checks.
- Run applicable lint, automated tests, and production build.
- Resolve critical errors and relevant warnings.
- Keep the Console free of application errors and React warnings.
- Report measured results; do not claim unperformed checks passed.

## 17. Lab 5 Scope & Execution Roadmap

### Exercises and In-Class Work

- **Bridge / Audit:** Review the Lab 4 application and identify legacy patterns.
- **Exercise 0.1:** Pure `useReducer` and Split Context.
- **Exercise 0.2:** Derived pagination and responsive UI.
- **Sprint 1:** Implement the assigned scope after Exercise 0.2.
- **Exercises 1.1 and 1.2:** Vertical reels, 60fps interaction, and Mongoose 8 atomic `$inc`.
- **Sprint 2:** Implement the assigned scope after Exercises 1.1 and 1.2.
- **Exercises 2.1 and 2.2:** Leak-free WebSockets, MongoDB Change Streams, and Firebase authentication.
- **Exercises 3.1 and 3.2:** Agentic WebMCP.
- **Sprint 3:** Implement the assigned scope and prepare for live defense.

### Take-Home Homework

- **Homework 1:** `#JusticeForHimassTanVuu` Telemetry Reels.
- **Homework 2:** Agentic WebMCP Copilot.
- **Homework 3:** Multi-Room Real-Time Chat & Deploy.

### Scope Boundaries

- Follow exact paths, filenames, component interfaces, room names, and acceptance criteria when provided in the specific task.
- Treat Lab 4 components and channels as inherited application details, not mandatory names for every Lab 5 task.
- Do not invent missing homework specifications from roadmap titles.
- Do not implement all exercises, sprints, or homework unless explicitly requested.

---

## Core Principle

HTML is the foundation. CSS enhances presentation.
JavaScript enhances behavior. AI enhances the developer.

Build a complete, accessible, maintainable React 19 application
using pure reducers, decoupled contexts, derived UI state,
efficient reels, atomic database updates, leak-free real-time
connections, and consent-based WebMCP tools.

Prioritize assignment compliance, verified behavior, security,
human accessibility, and small contract-first tasks.