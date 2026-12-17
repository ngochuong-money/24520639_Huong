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
