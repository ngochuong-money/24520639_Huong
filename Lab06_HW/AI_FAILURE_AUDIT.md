# AI Failure Audit

Record actual AI failures with original instructions, observed output, root cause, verified correction and evidence. Expected test-first failures and isolated test fixtures are excluded.

## Unauthorized checklist expansion

- Date recorded 2026-12-17.
- Original prompt was “ảnh minh chứng để xong hết tui mới chụp nha, và tui tự chụp bạn không cần chụp xong nhớ tick”.
- Faulty output added a new “Task 1 progress” section with 16 checkboxes, an “Acceptance criteria” heading and a screenshot note to TASK_DECOMPOSITION.md.
- Observed failure was an unsolicited change to the user's WBS structure. The user explicitly requested restoration.
- Root cause was interpreting permission to tick completed work as permission to restructure the progress document.
- Correction removed the entire inserted block and restored the original three Task 1 acceptance items. Future updates tick existing items after verification.
- Evidence is the conversation's restoration command and its successful readback showing the original Task 1 section. The restored WBS SHA256 before the current implementation was 653BBF99ADFC9B6D603DC2B06BB1F50072C8C482885296439FDB28BB906AB120. The correction occurred before the first Lab06_HW commit.

## Missing DOM types in test compilation

- Date recorded 2026-12-17.
- Original task required TypeScript Strict Mode and browser overflow tests as part of Task 1 verification.
- Faulty output created tsconfig.tools.json with Node types and the inherited ES2022 library, omitting DOM types for document references inside Playwright page.evaluate.
- Observed failure was TS2584 at tests/e2e/foundation.spec.ts lines 83 and 84 during npm.cmd run typecheck.
- Root cause was applying Node-only library assumptions to a test file containing browser-executed callbacks.
- Correction added DOM to tsconfig.tools.json compilerOptions.lib while preserving strict checks.
- Verification uses npm.cmd run typecheck and npm.cmd run verify after the correction. Final results are recorded in HOMEWORK_MAPPING.md.

## Task 2 - Truncated declarations during source transfer

- Date: 2026-12-17.
- Original prompt: "Task 2 — Shared UI, Routing & State Architecture", including the supplied UIAction and navigationGroups declarations.
- Faulty AI output: ui.types.ts stopped after UIState, and navigation.config.ts stopped after NavigationGroup, omitting UIAction and the navigationGroups array.
- Observed failure: source inspection found the missing action union; typecheck reported TS2724 for the missing navigationGroups export and implicit parameter types in Navigation.tsx.
- Root cause: a generated text-transfer script treated only selected unindented closing tokens as complete code boundaries. It discarded declarations ending with indented braces or array brackets.
- Correction: restored the full declarations, retained strict typing and checked every extracted module through compilation and ESLint. No compiler checks were suppressed.
- Verification: npm.cmd run verify; ui-reducer.test.ts, route-validation.test.ts and navigation.spec.ts. Remediation commit: 1d45ff72685280dbdd47b35893be38d6d51896d1.

## Task 2 - Conditional dialog removal lost focus

- Date: 2026-12-17.
- Original prompt: "Dialog focus management and Escape" and "Accessible native dialog" in the Task 2 checklist.
- Faulty AI output: Dialog synchronized showModal/close only while mounted; closePreferences called trigger.focus() while the modal still made the shell inert.
- Observed failure: Escape removed preferences but document.activeElement became BODY. preferences.spec.ts failed its trigger-focus assertion. A standalone Chromium probe reproduced it.
- Root cause: assuming native focus restoration survives React detaching the dialog before passive cleanup, and attempting focus restoration before removing modal inertness.
- Correction: Dialog captures the opener and closes/restores focus during cleanup; ignores stale close events after StrictMode reopening. RootLayout no longer attempts premature focus restoration.
- A separate test assumption was corrected after observing Chromium: Tab can visit browser chrome, where document.hasFocus() is false. The test still requires modal containment whenever the document has focus and verifies Tab, Shift+Tab and Escape.
- Verification: preferences.spec.ts keyboard containment and trigger-focus assertion; navigation.spec.ts drawer focus return; npm.cmd run verify. Remediation commit: 1d45ff72685280dbdd47b35893be38d6d51896d1.

## Task 2 - Invalid required select markup

- Date: 2026-12-17.
- Original prompt: "Accessible preferences form" and "W3C Nu verification" in Task 2.
- Faulty AI output: a required single-select began with <option value="dark">Dark</option>, without an empty placeholder option.
- Observed failure: Nu Checker exited 1 for production-preferences.html, requiring an empty first option value for this select configuration. The initial section-based Card also caused heading warnings on content without a heading.
- Root cause: relying on browser rendering and axe checks alone to assess HTML conformance, and assigning section semantics to a generic container.
- Correction: added an empty disabled placeholder option while preserving required and Zod validation. Card uses a neutral div and supplies a named region only when labelled.
- Verification: local Nu 26.12.17 checked 12 production-rendered route/dialog documents with exit 0 and no messages; accessibility.spec.ts and preferences.spec.ts passed. Remediation commit: 1d45ff72685280dbdd47b35893be38d6d51896d1.

## Task 2 - Missing favicon reduced Best Practices score

- Date: 2026-12-17.
- Original prompt: "Lighthouse Accessibility" and "Lighthouse Best Practices" with the 100/100 quality target in Task 2.
- Faulty AI output: index.html had no favicon link or favicon asset.
- Observed failure: initial mobile Lighthouse measured Accessibility 100 and Best Practices 96, reporting favicon.ico returning HTTP 404 in the browser console.
- Root cause: overlooking browser-initiated favicon requests when checking the application console through Playwright alone.
- Correction: added public/favicon.svg and its explicit link in index.html.
- Verification: Lighthouse 13.9.0 returned Accessibility 100 and Best Practices 100 for mobile/desktop in dark/light themes. Remediation commit: 1d45ff72685280dbdd47b35893be38d6d51896d1.

## Task 5 compilation errors

- Original request: implement Social Evidence Feed & Stories with typed Pusher and Change Streams integration.
- Faulty output: captured an optionally undefined MongoDB connection in the watcher closure and accidentally inserted viewerReactionSchema into two existing getFeed calls while adding its import.
- Observed failure: TS18048 in feed-realtime.ts and TS2554 in feed.service.ts.
- Root cause: TypeScript closure narrowing and an overly broad string replacement during integration.
- Correction: capture the verified database in a non-optional local constant and remove the extra function arguments.
- Verification: API and web type checks passed; 11 targeted tests passed after correction.

## Task 6 optional-auth compilation error

- Original request: implement civic routes with optional Firebase authentication for public endpoints.
- Faulty output: the optional authentication middleware returned the authenticated handler on one branch and called next() without returning on the other.
- Observed failure: TS7030 at civic.routes.ts line 76 during strict compilation.
- Root cause: inconsistent control-flow return values under noImplicitReturns.
- Correction: return next() on the public branch.
- Verification: API type checking and targeted lint passed; civic contract and petition concurrency tests passed.

## Task 8 test compilation import

- Original request: implement the offline queue and regression tests.
- Faulty output: useOptimisticFeed.ts used an extensionless relative type import when imported by the NodeNext test project.
- Observed failure: TS2307 in tsconfig.tools.json compilation.
- Root cause: browser bundler import resolution differs from NodeNext test resolution.
- Correction: use the .js extension for the offline.types import.
- Verification: web and tools type checks passed after the correction.

## Task 9 strict tool output inference

- Original request: implement read-only tools with strict input/output schemas.
- Faulty output: async evidence search and timeline handlers returned untrustedContent: true with its type widened to boolean.
- Observed failure: TS2322 in webmcp.readonly.ts due to required literal true.
- Root cause: TypeScript widened the literal property in the inferred async return value.
- Correction: preserve the literal type with as const while retaining the strict Zod output contract.
- Verification: web and tools type checks and the WebMCP unit tests passed after correction.

## Task 10 MCP Playwright version mismatch

- Original request: implement the developer audit server and verify its new tools.
- Faulty output: the audit workspace initially used Playwright 1.66.1 while the existing axe and Playwright test stack resolved 1.66.0.
- Observed failure: TS2322 assigning Page to AxeBuilder due to incompatible playwright-core declarations.
- Root cause: duplicate versions of Playwright Core in the workspace.
- Correction: use the shared @playwright/test 1.66.0 dependency in the audit workspace.
- Verification: MCP production build and real Chromium axe fixture tests pass.

## Task 13 headless browser visibility test

- Original request: collect actual LCP, INP and CLS after interaction.
- Faulty generated test: assumed bringing another headless Chromium page to the front always changes document.visibilityState to hidden.
- Observed failure: the initial performance test timed out after 5 seconds waiting for visibilityState.
- Root cause: headless Chromium did not deliver the assumed tab visibility transition.
- Correction: capture actual Web Vitals events in the Playwright host and navigate away to finalize the page lifecycle.
- Verification: the corrected performance test passed with observed LCP 856 ms, INP 56 ms and CLS 0.

## Task 14 Sentry empty DSN validation

- Original request: initialize Sentry only when configured and preserve app startup.
- Faulty generated output: z.url().refine(value => new URL(value).protocol === "https:") constructed a URL even when the DSN was empty.
- Observed failure: Chromium matchday test could not find the main element because Sentry module initialization threw Invalid URL.
- Root cause: Zod refinements may execute after failed format checks.
- Correction: compose a string prefix check with z.url() using pipe, and disable Sentry initialization in test mode.
- Verification: the blank DSN unit check and retried Chromium matchday navigation test passed.

## Deployment: Cloudinary response contract

- Original request: replace the R2 presigner with Cloudinary signed direct uploads and keep metadata verification before publication.
- Faulty generated output: one Zod resource schema required `etag` on every Cloudinary response, and the unit-test stubs were written with `etag` too.
- Observed failure: on the live Vercel/Render deployment, a real JPEG upload reached Cloudinary but POST /api/v2/media/complete answered 502 ("Request failed: 502").
- Root cause: only the upload response carries `etag`; the Admin resource lookup and rename responses do not. The stubs mirrored the assumption instead of the provider's real responses.
- Correction: make `etag` optional and fall back to the immutable `asset_id:version`; update the stubs to the real lookup/rename shape and assert the stored identifier.
- Verification: a direct diagnostic against the real Cloudinary account returned 200 for upload, lookup, download and rename and listed the actual response keys; media unit tests 29/29, API typecheck and ESLint passed. After redeploying e71d855 to Render, the same live JPEG upload completed: the page showed "Upload completed successfully" with a media ID, image/jpeg and 28.1 KB.
