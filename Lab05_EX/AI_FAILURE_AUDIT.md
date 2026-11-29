# AI_FAILURE_AUDIT.md

## Exercise 0.1 — observed issues and corrections

- A copied Gallery integration test asserted the dialog's `open` attribute as
  soon as its lazy-loaded heading appeared, before the dialog effect completed.
  The first full client run failed that assertion. Changed it to `waitFor` the
  observable modal state; the full suite subsequently passed. Production Gallery
  and Lightbox code were unchanged.
- Initial lint found an icon destructured in a callback parameter that the current
  unused-argument rule did not recognize as JSX usage, and a render counter in a
  provider test rejected by the Hooks purity rule. Moved icon destructuring into
  the callback body and used a Vitest render spy. Final lint passes without rule
  suppressions.

## Exercise 0.2 — observed test correction

- An added render-isolation test assumed a Profiler surrounding ThemeToggle
  would report its context-driven update. The button changed to light while
  that callback count stayed unchanged, so the assertion failed. Changed the
  test to count calls to the real ThemeToggle implementation through a Vitest
  spy, while retaining Profiler checks for grid commits. Pagination leaves the
  theme render count unchanged, and toggling the theme increases it. The focused
  suite subsequently passed. No production workaround was added.

## Exercise 1.1

- Lint flagged the keyboard scroll region and missing video captions. Kept the
  labeled, focusable region with narrowly documented lint exceptions. Captions
  need verified transcripts if the supplied clips contain speech; no dummy track
  was added. Browser playback and performance remain for owner verification.

## Exercise 1.2

- The first body check accepted text/plain payloads because express.json() left
  req.body undefined. A regression test failed (200 instead of 400). Rejecting
  unparsed bodies before the database update fixed the test.

## Exercise 2.1

- A room-switch test found old messages retained by the hook. Added a reducer
  reset on subscription change and an AbortSignal guard for queued callbacks;
  the regression and lifecycle tests pass.
- Lint rejected synchronous initialization-error state updates in the Auth
  effect. Moved external session setup to an asynchronous callback with cleanup.

## Exercise 2.2

- The initial source extraction included the next file heading in firebaseAdmin.js.
  The contract test caught the syntax error. Corrected the file boundary and
  reran the contract tests successfully.

## Exercise 3.1

- The first search validator accepted an inherited player alongside an unknown
  own field. A regression test caught it; requiring an own player property fixes
  input validation without changing the source data.

## Exercise 3.2

- Consent tests caught mutable user/room references, truthy non-boolean approval
  and pending dialogs surviving an interaction failure. Captured the approved
  identity/room, require true, and abort each invocation during final cleanup.
- StrictMode dialog cleanup triggered a false cancellation. Ignore cleanup close
  events and delayed close events on a reopened dialog; the regression now passes.

## Chat response handling

- An empty API/proxy response exposed a JSON parser error while sending a message.
  Added readable HTTP/invalid-response errors while preserving cancellation and
  never retrying a POST automatically. Two regression tests cover empty responses.

## HTML semantics

- Nu Checker reported main nested inside section and evidence articles without
  their own headings. Changed the layout and card body wrappers to div so main
  has valid ancestors and each existing card heading belongs to its article.
