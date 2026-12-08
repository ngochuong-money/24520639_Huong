# AI_FAILURE_AUDIT.md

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
