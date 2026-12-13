# AI_FAILURE_AUDIT.md

## Purpose

This document records genuine failures introduced by AI-generated implementations,
guides or verification scripts during Lab 5 and Lab 6 development. Lab 6 entries start
at `LAB06-`.

Each entry records the original prompt, the faulty AI output and observed failure,
the root cause, the verified correction and the evidence.

Synthetic test fixtures and intentional failing tests (the "Fail Test" step of
Contract → Fail Test → Implement → Refactor) are excluded.

## BACKEND-SETUP-001

- Task: Initialize the backend package in `server/`.
- Failure prompt: Set up backend dependencies and npm scripts without implementing handlers.
- Observed failure: `npm.cmd init -y --prefix server` initialized the frontend package instead of creating `server/package.json`, adding unrelated package metadata.
- Root cause: Assumed `npm init` would use `--prefix` as its working directory.
- Corrected diff: Removed the added frontend fields (`description`, `main`, `keywords`, `author`, `license`), then ran `npm.cmd init -y` with the working directory explicitly set to `server/`.
- Verification evidence: Frontend `package.json` returned to its original 550-byte content; `server/package.json` was created in the intended directory with ES modules and the requested start, dev, and test scripts.

## BACKEND-SETUP-002

- Task: Verify backend dependency imports.
- Failure prompt: Check that installed backend libraries load successfully.
- Observed failure: The inline `node -e` verification command lost string quotes through PowerShell's native argument handling and raised a SyntaxError before importing dependencies.
- Root cause: Used nested quoted JavaScript as a native command argument.
- Corrected diff: Piped a literal PowerShell here-string to `node --input-type=module` instead; no application changes were needed.
- Verification evidence: The corrected command exited successfully and printed `import OK` for all nine checked libraries (Express, Mongoose, CORS, dotenv, Firebase Admin, Pusher, Zod, express-rate-limit, supertest).


## BACKEND-SETUP-003

- Task: Inspect the Exercise MongoDB configuration for reuse.
- Failure prompt: Check the existing configuration without exposing credentials.
- Observed failure: A verification script run from the frontend root could not resolve backend-only dotenv (ERR_MODULE_NOT_FOUND).
- Root cause: Incorrect working directory for an ESM script importing backend dependencies.
- Corrected diff: Ran from server/ and adjusted the relative Exercise path; no application changes were needed.
- Verification evidence: The script loaded the URI without printing it. Atlas checks then reported genuine DNS/TLS failures; the independent Homework replica set passed connection, transaction and Change Stream checks.

## BACKEND-SETUP-004

- Task: Start frontend and backend together.
- Failure prompt: Stop the previous frontend, then verify npm.cmd run dev:all.
- Observed failure: Vite refused startup because an earlier Homework Vite child process was still running.
- Root cause: Interrupting the parent npm command had not terminated its Vite child on Windows.
- Corrected diff: Verified the old process command line belonged to Lab05_HW/node_modules/vite, stopped that process only, then restarted dev:all.
- Verification evidence: Both services started. Chrome verified the connected page without Console errors/warnings or horizontal overflow at all three requested widths.

## TASK2-001

- Task: Shared layout and icon rendering.
- Failure prompt: Implement the Task 2 UI and run ESLint without disabling rules.
- Observed failure: ESLint reported three destructured Icon parameters as unused despite their JSX references.
- Root cause: The ESLint configuration did not mark JSX variable references as used.
- Corrected diff: Added eslint-plugin-react and enabled react/jsx-uses-vars; retained no-unused-vars.
- Verification evidence: ESLint passed after the configuration change.

## TASK2-002

- Task: Stable loading layout.
- Failure prompt: Verify lazy routes and the loading skeleton across mobile, tablet and desktop.
- Observed failure: Initial mobile layout shift measured 0.0232; after fixing the dashboard frame, reduced-motion testing exposed a further 0.0178 shift from the body's default margin.
- Root cause: The fallback reserved less space than the loaded content, and global CSS loaded through JavaScript after an initial paint.
- Corrected diff: Made the dashboard a viewport-height grid with a scrolling main region; loaded global CSS as a stylesheet in the document head.
- Verification evidence: Delayed-route checks measured CLS 0 at 375, 768 and 1440px with reduced motion; skeleton aria-busy and aria-live attributes were verified.

## TASK2-003

- Task: Verify context isolation with React Profiler.
- Failure prompt: Ensure unrelated domains and dispatch consumers do not re-render.
- Observed failure: A probe's state updated but the outer Profiler callback did not register the expected positive-control commit.
- Root cause: The test instrumented an ancestor of the context subscriber rather than returning the Profiler from the subscribed probe.
- Corrected diff: Moved each state probe's Profiler inside its context consumer and added a positive-control theme update to the ThemeToggle check.
- Verification evidence: Both isolation tests passed, checking subscribed updates, unrelated domains and stable dispatch consumers.

## TASK2-004

- Task: Navigation focus and scroll reset.
- Failure prompt: Keep mobile navigation accessible and reset the main scroll position on navigation.
- Observed failure: jsdom lacked Element.scrollTo, causing two routing tests to fail before NavLink could navigate.
- Root cause: The handler assumed a scrolling API that the test DOM did not implement.
- Corrected diff: Reset scrollTop directly instead of calling scrollTo.
- Verification evidence: Routing tests passed; Chrome verified keyboard navigation, focus transfer and Escape handling.

## TASK3-001

- Task: Verify evidence request cancellation.
- Failure prompt: Run a basic UI smoke check for the new evidence flow.
- Observed failure: The probe found no Chrome requestfailed event in its 200ms observation window.
- Root cause: The test assumed intercepted-request events arrived immediately and did not synchronize with the pending fetch.
- Corrected diff: Waited for the fetch to start and observed its AbortSignal on route unmount instead of relying on Chrome event timing.
- Verification evidence: The pending request signal was aborted after navigation to Community Chat; no product-code change was needed.

## TASK4-001

- Task: Accessible video and keyboard scrolling.
- Failure prompt: Implement ReelCard and a keyboard-accessible vertical feed without disabling ESLint checks.
- Observed failure: ESLint rejected the video without caption tracks and the focusable section. Adding an explicit region role to the section then triggered no-redundant-roles.
- Root cause: The supplied markup lacked a caption track and the linter did not recognize the implicit named scroll region as an allowed focus target.
- Corrected diff: Added captionsUrl validation, a video caption track and a descriptive VTT for silent synthetic demos; used an explicit named region on the scrolling container and allowed region in the tabindex rule.
- Verification evidence: ESLint and build passed; Chrome verified playback, reduced motion, cleanup and no horizontal overflow at three widths.

## TASK4-002

- Task: Reduced-motion smoke check.
- Failure prompt: Confirm proximity snapping when reduced motion is enabled.
- Observed failure: The probe expected computed scroll-snap-type to equal "y proximity" but Chrome returned "y".
- Root cause: Computed CSS omits the default proximity keyword.
- Corrected diff: Accepted the equivalent computed values "y" and "y proximity" without changing product behavior.
- Verification evidence: The corrected Chrome check passed alongside stopped marquee animation and paused videos.

## TASK6-001

- Task: Commit the messaging contract before implementation.
- Failure prompt: Add and commit docs/API_CONTRACT.md, then run the Message API Fail Test.
- Observed failure: git add could not find docs/API_CONTRACT.md when the command ran from server/.
- Root cause: Used a frontend-root-relative path with the backend working directory.
- Corrected diff: Ran the commit command from Lab05_HW; no incorrect files were staged or committed.
- Verification evidence: Contract commit a05fb69 preceded the Message API implementation and the expected TDD failures.

## TASK7-001

- Task: Publish MongoDB inserts through Pusher.
- Failure prompt: Implement the Change Stream worker and verify live delivery between two sessions.
- Observed failure: Private subscriptions connected, but the peer did not receive the first message. The worker repeatedly reported an interruption.
- Root cause: Mongoose 8 Model.watch() returns a wrapper without Symbol.asyncIterator, while the supplied worker used for-await iteration. The initial mock returned an async generator and did not expose this incompatibility.
- Corrected diff: Switched to model.collection.watch(), which returns the native driver cursor; updated the recovery test fixture to match the collection interface.
- Verification evidence: Publishing/resume tests passed. Two authenticated browser sessions received 20 live messages, with no duplicates and one active Pusher WebSocket each.

## TASK7-002

- Task: Count actual Pusher WebSockets.
- Failure prompt: Verify one active socket per authenticated session.
- Observed failure: The first probe counted zero Pusher sockets despite successful private subscriptions.
- Root cause: URL matching assumed .pusher.com/ and excluded URLs containing an explicit :443 port.
- Corrected diff: Parsed the URL and matched its hostname instead.
- Verification evidence: The corrected probe measured one active socket per session and no new sockets across 20 messages or rapid room changes.

## TASK8-001

- Task: Adapt supplied Task 8 example code.
- Failure prompt: Extract sample code from the pasted instructions.
- Observed failure: The extraction initially included explanatory prose in a test file and failed to create a missing services directory; tests could not load.
- Root cause: Used non-ASCII shell delimiters and overly broad text boundaries without validating extracted code.
- Corrected diff: Used explicit code boundaries, created directories first and checked extracted tails. No intentional TDD failure is included in this entry.
- Verification evidence: Toolkit/registry tests and ESLint passed after correction.

## TASK8-002

- Task: Verify read API and native registration cleanup.
- Failure prompt: Run focused API and Chrome smoke checks.
- Observed failure: Existing API tests returned 500 when invoked from the frontend root; a browser probe observed two tools immediately after the URL changed.
- Root cause: Backend tests loaded dotenv from the wrong working directory; browser probe checked the URL before React committed the destination and ran cleanup.
- Corrected diff: Ran backend tests through the server npm script and waited for the destination heading plus the native tool list to settle.
- Verification evidence: Backend evidence checks passed; real native getTools() returned zero after route unmount. No application workaround or delayed cleanup was added.

## TASK9-001

- Task: Explain and resolve consent API compatibility.
- Observed failure: Suggested that finding a compatible older browser could complete native requestUserInteraction verification without evidence that the API had shipped.
- Root cause: Treated a historical draft interface as an implemented browser capability. WebMCP PR205 explicitly states the removed interface was not implemented at removal.
- Corrected diff: After the user authorized the alternative, current native execution now waits for the website's explicit approval dialog; an actual legacy callback is used only when present. Updated contracts, UI, discovery and verification wording without fabricating a native consent client.
- Verification evidence: Real Chrome158 executeTool: Approve one POST/one draft; Deny/Escape/logout/unauthorized zero additional writes. Focused tests, lint and build passed. Reference: https://github.com/webmachinelearning/webmcp/pull/205

## TASK10-001

- Task: Verify final HTML and preview behavior.
- Observed failure: An initial preview on5174 failed CORS against the5173 client configuration, and Nu found aria-disabled on a disabled Review button.
- Root cause: Preview used the wrong configured origin; the form emitted both native disabled and aria-disabled=false. The online Nu recheck later returned a browser challenge and could not be parsed as JSON.
- Corrected diff: Used the production build on the configured5173 origin, emitted aria-disabled only for an enabled pending button, and ran the official Nu jar locally via stdin. Read the jar's actual CLI help and used '-' instead of the initially assumed unsupported --stdin option.
- Verification evidence: Lighthouse100/100 Accessibility/Best Practices on all three pages; local Nu returned zero messages for each page after the HTML correction.

## TASK10-002

- Task: Keep hosting login browser available.
- Observed failure: A browser inspection disconnected/closed the isolated deployment window, and dashboard URLs alone did not transfer authentication from the user's regular Chrome tabs.
- Root cause: Assumed an attached automation session could be closed without affecting the shared browser, and initially conflated dashboard links with an authenticated accessible session.
- Corrected workflow: Reopened the isolated session; honored the user's preference to operate their own authenticated tabs with exact deployment instructions. No personal Chrome profile or login cookies were copied.
- Verification evidence: No hosting deployment is claimed until actual service URLs and online flows are verified.

## TASK10-003

- Task: Scan the final QA checkpoint for committed credentials.
- Observed failure: The scanner first treated the public localhost MongoDB example as a secret, then exceeded the child-process output limit while reading an MP4. The checkpoint commit ran before the corrected scan completed.
- Root cause: Included credential-free local connection strings in the sensitive-value set, skipped binary files only after reading them, and did not gate the commit on successful scan output.
- Corrected workflow: Selected credential-bearing MongoDB URIs only, skipped known media before reading content and scanned the exact committed HEAD text with an explicit buffer limit before any push.
- Verification evidence: All28 checkpoint paths were inside Lab05_HW; all26 text files passed the credential/private-key scan. The two remaining files were the known Samplelib demo videos. No private environment files were tracked and nothing was pushed.


## LAB06-TASK2-001

- Task: Implement Exercise 0.1 authentication in EvidenceHub.
- Observed failure: The first production build reported TS2488 in AuthProvider's useMemo dependency array.
- Root cause: A text replacement intended for the context value also spread a session object into the dependency array.
- Corrected diff: Keep ...session in the context value and use session as one dependency.
- Verification evidence: The corrected strict TypeScript compilation and production build pass; oxlint passes. All 9 Vitest tests pass. A Chrome smoke check verifies dialog opening, mismatched-password rejection, Escape closing, and no page errors or overflow at 375px.


## LAB06-TASK4-001

- Task: Integrate Sprint 1 components with authentication and the delta feed.
- Observed failure: The browser smoke test reported duplicate React keys for guest components.
- Root cause: EvidenceUploadForm and PostStream used the same user/guest key while rendered as siblings.
- Corrected diff: Prefix draft and stream keys separately, preserving draft/Like resets when the authenticated user changes.
- Verification evidence: Chrome + real Pusher smoke test passes with zero page errors or duplicate-key warnings; strict TypeScript/build and oxlint pass. All 30 unit tests pass.


## LAB06-TASK5-001

- Task: Implement Exercise 1.1 storage services on the existing Lab06_EX workspace.
- Observed failures: A generation command ran with the server directory as cwd while using workspace-relative paths, creating an unintended server/server subtree. The first signing test also assumed a path-style bucket URL, while the installed SDK uses virtual-hosted bucket addressing.
- Root cause: Incorrect cwd assumption and an unverified SDK endpoint-layout assumption in the test.
- Corrected workflow: Move generated files into the intended server/src paths and remove only the empty accidental directories. Assert the actual bucket hostname and pending object path while retaining MIME/length signature and expiration checks.
- Verification evidence: 16 backend tests and 33 frontend tests pass; strict TypeScript, lint and builds pass. No real cloud upload is claimed without R2 configuration. The intentional missing-utility Fail Test is not counted as an AI failure.


## LAB06-R2-CONFIG-001

- Task: Configure and verify the user's R2 credentials.
- Observed failure: The first live bucket check returned HTTP 403 SignatureDoesNotMatch.
- Root cause: The secret copied from the screenshot contained a transcription error.
- Corrected workflow: Replace only the ignored server/.env credential fields using the user's exact text, without printing or committing credential values.
- Verification evidence: Real bucket access, CORS preflight, presigned PUT, metadata/ETag checks, conditional copy and public image retrieval pass. Both temporary test objects were deleted.


## LAB06-TASK7-001

- Task: Implement Sprint 2 ImageUpload preview for the direct media upload pipeline.
- Failure prompt: Implement ImageUpload from the supplied AI-generated Task 7 guide (validation, preview and Remove image).
- Observed failure: The supplied component created the preview object URL inside useEffect and called setPreview synchronously in that effect. oxlint reported react(set-state-in-effect) at ImageUpload.tsx:29 ("Calling setState synchronously within an effect can trigger cascading renders").
- Root cause: The generated code used an effect to derive render state from the file prop instead of creating the preview in the event that selected the file.
- Corrected diff: Create the object URL in selectFile together with onChange; keep the effect only to revoke the previous URL when the preview changes or the component unmounts. This matches the pattern already verified in Sprint 1.
- Verification evidence: oxlint passes with no warnings; strict TypeScript and production build pass; all 53 frontend tests pass (20 new Task 7 tests). Browser preview behavior is still part of the pending Task 7 manual verification.


## LAB06-TASK7-002

- Task: Add a server-side idempotency key so Retry cannot duplicate a post whose 201 response was lost.
- Failure prompt: Write the client Fail Test proving every retry sends the same clientRequestId.
- Observed failure: After the implementation, the test still failed with "TypeError: Body is unusable: Body has already been read". Fixing that then exposed strict TypeScript errors TS2493/TS2352 in the test's mock call typing.
- Root cause: The fetch mock used mockResolvedValue with a single Response instance, but a Response body can be read only once and publishEvidence was called twice. The mock was also declared without parameters, so its recorded call tuple was typed as empty.
- Corrected diff: Create a fresh Response on each call and give the mock the fetch parameter signature (input, init); read init?.body directly. No product code was changed for this failure.
- Verification evidence: 54 frontend tests and 42 backend tests pass; strict TypeScript, oxlint and both builds pass. A real lab06_ex smoke run created one document from two concurrent same-key requests, returned the same _id on a later retry, still allowed keyless posts, and deleted all 3 temporary documents (0 remaining).


## LAB06-TASK8-001

- Task: Implement the audit_wcag_buttons MCP tool with a TypeScript AST.
- Failure prompt: Implement auditWcagButtons.ts from the supplied AI-generated Task 8 guide, which imports `ts from "typescript"` and states that the installed TypeScript provides the parser.
- Observed failure: The installed typescript@7.0.2 (native port) exports no classic compiler API. Checking it at runtime printed `createSourceFile undefined` and `isJsxOpeningElement undefined`, so the supplied tool would fail on its first call.
- Root cause: The guide assumed the TypeScript 5/6 JavaScript compiler API without checking the installed major version. TypeScript 7 exposes only `unstable/*` subpaths.
- Corrected diff: Add the runtime dependency `typescript6` (npm alias of typescript@6.0.3, which has the compiler API) and import it in auditWcagButtons.ts. Keep typescript@7 as the build compiler. Also skip buttons with spread props, whose type and label cannot be resolved statically.
- Verification evidence: typescript6 reports 6.0.3 with createSourceFile available. All 22 MCP tests pass; strict TypeScript and build pass. A real stdio JSON-RPC session listed both read-only tools and called audit_wcag_buttons on 17 workspace files (isError=false, valid structuredContent), with 0 non-JSON stdout lines.


## LAB06-TASK9-001

- Task: Connect the QA agent to Chrome DevTools MCP over stdio.
- Failure prompt: Implement mcpClients.ts from the supplied AI-generated Task 9 guide.
- Observed failure: The guide launched `node_modules/chrome-devtools-mcp/build/src/bin/chrome-devtools-mcp.js`, but the installed chrome-devtools-mcp@1.16.0 declares its bin as `./out/Default/gen/src/bin/chrome-devtools-mcp.js`. The guided path would fail to start the DevTools client.
- Root cause: The executable path was assumed from an older package layout instead of read from the installed package.json "bin" field.
- Corrected diff: Use the bin path from the installed package.json. The real tools/list input schemas were also confirmed (pageId, reload, autoStop, pageSize) before writing browserTools.ts.
- Verification evidence: A live session connected all three MCP servers, and devtools new_page, list_pages, performance_start_trace, list_network_requests and list_console_messages returned isError=false on http://localhost:5173/.

## LAB06-TASK9-002

- Task: Live verification script for browser performance tools.
- Failure prompt: Measure the EvidenceHub page through Chrome DevTools MCP.
- Observed failure: The first trace reported "URL: about:blank" and the console/network tools returned no data.
- Root cause: The verification script's pageId regex expected "N: http://..." but list_pages prints "N: EvidenceHub — Lab 6 (http://...)", so it fell back to page 1 (about:blank). Product code was not involved: the agent reads pageId from list_pages itself.
- Corrected workflow: Matched the actual list_pages format and selected pageId 2.
- Verification evidence: The rerun traced http://localhost:5173/ (LCP 1041 ms, CLS 0.00, lab/dev mode), listed 31 network requests (all 200/304) and 4 console messages. INP is reported as not measured.


## LAB06-TASK10-001

- Task: Add ESLint quality gates for client, server and mcp-server.
- Failure prompt: Install eslint, @eslint/js, typescript-eslint and globals and lint all packages, as written in the supplied AI-generated Task 10 guide.
- Faulty output: The guide assumed typescript-eslint works with the installed TypeScript. The packages used typescript@7.0.2, but typescript-eslint@8.75.0 declares the peer range `typescript >=4.8.4 <6.1.0`. TypeScript 7 also has no JavaScript compiler API (see LAB06-TASK8-001), which the typescript-eslint parser needs.
- Root cause: No check of the installed TypeScript major version against the linter's peer dependency range.
- Corrected diff: Pin typescript to ~6.0.3 in all three packages. This lets mcp-server import `typescript` directly and drop the `typescript6` alias. Keep strict mode and all tsconfig options unchanged. The only rule option added is `no-namespace` with `allowDeclarations: true`, for the Express `declare global` augmentation.
- Verification evidence: typecheck, ESLint, Vitest (54/42/46) and builds pass in all three packages. Server gates also pass in a clean copy installed with `npm ci` and no .env file.

## LAB06-TASK10-002

- Task: Run the new Playwright E2E suite against the developer's running Vite server.
- Failure prompt: Implement the Career, QA Agent and Media pages, then run `playwright test`.
- Faulty output: The new page files were written with shell redirection while the user's Vite dev server was running. Vite cached an empty transform of CareerPage.tsx (sourcesContent ""), so the app failed with "does not provide an export named 'default'". 25 E2E tests then failed, because `main` never rendered.
- Root cause: Overwriting through redirection truncates the file before writing. The dev server's watcher transformed the empty intermediate file and served it from cache.
- Corrected workflow: Confirmed the source was correct (production build passed, and `?t=1` served the export), then touched the new files so Vite re-transformed them. No code change and no server restart were needed.
- Verification evidence: All 25 Playwright tests passed afterwards: feed, routes, keyboard, 12 responsive, 5 axe and console.

## LAB06-TASK10-003

- Task: Simulate CI (clean checkout, `npm ci`, no .env) for the server package.
- Failure prompt: Verify the server gates do not depend on local environment files.
- Faulty output: The first simulation reported typecheck and build failures (tsc printed its help text).
- Root cause: The simulation's `git archive HEAD:<path>` ran with a repository-relative path from a subdirectory, extracted nothing, and left the copy without tsconfig.json. It was a verification-script error, not a project defect: server/tsconfig.json is tracked.
- Corrected workflow: Re-ran `git archive HEAD` from inside the package directory, so the copy included tsconfig.json.
- Verification evidence: The corrected clean copy passed typecheck, lint, 42 tests and build.

## LAB06-TASK10-004

- Task: Run the Lab 6 CI workflow on GitHub Actions.
- Failure prompt: Use the supplied AI-generated lab6-ci.yml with `node-version: "22"` and `npm ci`.
- Faulty output: The first real run (49093370041) failed in "Quality Gates - server": `npm ci` exited with EUSAGE, "Missing: gcp-metadata@5.3.0 from lock file" (plus gaxios, node-fetch and others).
- Root cause: The lock files were generated by npm 11 (Node 24, the development machine). Node 22 ships npm 10, which resolves firebase-admin's optional dependency tree differently and judges the lock out of sync. The guide picked Node 22 without checking the npm version that wrote the locks.
- Corrected diff: Set `node-version: "24"` for every CI job, matching local development. Lock files were not rewritten.
- Verification evidence: Reproduced locally on a copy of server/package.json and package-lock.json: `npm@10 ci` failed with the same "Missing: gcp-metadata@5.3.0", while `npm@11 ci` installed 426 packages. The GitHub Actions rerun result is recorded in README.md.
