# Lab 5 Homework

Task 1 sets up React 19, Vite, React Router 7, Express 5 and Mongoose 8.
Task 2 adds a shared dashboard with independent theme, evidence and chat
contexts and lazy-loaded routes. Task 6 adds Firebase Google login and
protected room history/sending. Task 7 adds Pusher realtime chat; WebMCP remains deferred.

## Install

From `Lab05_HW`, using PowerShell and Node.js 24:

```powershell
npm.cmd ci
npm.cmd --prefix server ci
Copy-Item .env.example .env
Copy-Item server/.env.example server/.env
```

Copy the environment templates only when the destination files do not
already exist, to preserve local configuration. Never commit `.env`
files, database credentials or private service-account files.
Set `VOTER_COOKIE_SECRET` and `VOTER_HASH_SECRET` to independent random
secrets in `server/.env`. Task 5 uses signed anonymous browser sessions;
clearing cookies creates a new voter identity. Endorsements still use these
cookies in Task 6. Configure `VITE_FIREBASE_*` from the Firebase Web App and
the matching `FIREBASE_*` Admin credentials in the ignored environment files.
Enable Google sign-in and authorize `localhost` in Firebase Authentication.
Configure `VITE_PUSHER_KEY` / `VITE_PUSHER_CLUSTER` in the frontend environment
and `PUSHER_APP_ID`, `PUSHER_KEY`, `PUSHER_SECRET`, `PUSHER_CLUSTER` on the server.

## Local MongoDB replica set

MongoDB Server is already installed on this machine. Start the dedicated
Homework replica set in one terminal:

```powershell
npm.cmd run db:local
```

The helper finds MongoDB under `Program Files/MongoDB/Server` on Windows,
or uses `mongod` from PATH on other systems. Set `MONGOD_PATH` if needed.
It binds to `127.0.0.1:27018`, initializes `lab05hw-rs`, and keeps running
until stopped with Ctrl+C. Data and runtime logs stay inside the
Git-ignored `.mongodb/` directory.

Set this value in `server/.env`:

```dotenv
MONGODB_URI=mongodb://127.0.0.1:27018/lab05_homework?replicaSet=lab05hw-rs
```

The existing MongoDB service on port 27017 and Exercise configuration
remain independent. A replica set is required for the transactions and
Change Streams used in later tasks.

MongoDB Atlas is also supported: replace `MONGODB_URI` with your own valid
Atlas connection string, using the `lab05_homework` database. In that case,
the local helper is unnecessary. The Atlas URI found in Exercise could not
connect during setup (system DNS SRV failure, then TLS handshake failure);
local replica-set verification was used instead.

## Run

With MongoDB running, open a second terminal in `Lab05_HW`:

```powershell
npm.cmd run dev:all
```

- Frontend: http://localhost:5173/
- Health API: http://localhost:5000/api/v2/health

The frontend provides `/reels`, `/copilot` and `/chat` workspaces, theme
switching and room selection. View Task 2 without the backend using
`npm.cmd run dev`. The Health API remains available separately. The server waits for
MongoDB before listening; missing or invalid database configuration causes
startup to fail with a safe message. Stop the development servers with
Ctrl+C. Task 6 requires valid Firebase Admin credentials at server startup.
Messages are published from a single MongoDB Change Stream to private Pusher
channels. Each authenticated Chat workspace owns its store and one shared
Pusher client; logout or navigation releases both. History reconciliation
runs after subscription/reconnection and every 30 seconds, covering the latest
100 messages. Resume tokens are in memory; run one stream worker per deployment.

## Checks

```powershell
npm.cmd run test:server
npm.cmd run test:client
npm.cmd run lint
npm.cmd run build
git check-ignore .env server/.env .mongodb/
git ls-files -- .env server/.env
```

The final command must produce no output. Backend tests use Supertest and
do not require MongoDB. Frontend tests use Vitest, jsdom and Testing Library.
`test:client` discovers frontend tests only; Node's runner owns backend tests.

## Task 1 verification

- Contracts committed before backend handlers in `5bd3e13`.
- The initial two backend tests failed for missing health and JSON 404 behavior.
- Backend tests: 5 passed, including safe 400/413 responses and CORS headers.
- Frontend tests: 4 passed, including health failures and StrictMode cancellation.
- ESLint and production build passed.
- Local replica-set connection, transaction commit and Change Stream event verified;
  the temporary check collection was removed afterward.
- Chrome verified the connected page at 375, 768 and 1440px: no horizontal
  overflow, Console errors, Console warnings or uncaught page errors.
- No screenshots were created.

The four documents in `docs/` define the proposed API, state, event and
WebMCP interfaces. Their feature endpoints and tools are not implemented
by this setup task.

## Read-only Evidence Copilot (Task 8)

Open `/copilot`, choose an evidence record and analyze telemetry or compare the ban timeline. Both the human interface and native agent tools share the same validated GET-only toolkit. Simulated/unverified labels and source URLs are retained; absent measurements display Unavailable. Capture time is stored separately as nullable evidenceTimestamp, never inferred from database createdAt. Existing records without capture time compare as UNKNOWN.

For native tools, use a compatible Chrome build and enable `chrome://flags/#enable-webmcp-testing` locally, then relaunch. The page detects document.modelContext with navigator.modelContext fallback, and registers queryEvidenceTelemetry and compareBanTimeline while Copilot is mounted. Task 9 adds the consent-gated draftCommunityAppeal tool to the same registry. No OpenAI key or chatbot service is needed. Browsers without WebMCP retain manual analysis. Registration failure also leaves manual analysis available.

Chrome 158 local native getTools()/executeTool() checks used the experimental WebMCP flag; ordinary Chrome used the manual fallback. Unit-test stubs verify legacy registration/race handling, not actual legacy browser support. Origin-trial enrollment and production deployment are deferred to deployment work.

The three evidence GET endpoints share 100 requests/minute/IP. Rate-limit storage is process-local; configure a trusted proxy and shared store according to the actual hosting topology when deploying multiple instances.

API compatibility and native API changes: [Chrome WebMCP updates](https://developer.chrome.com/docs/ai/webmcp/updates), [local setup](https://developer.chrome.com/docs/ai/webmcp#local-webmcp).

## Agentic consent and private drafts (Task 9)

Sign in and select evidence on `/copilot`. Enter 20-2000 characters in Proposed appeal, choose Review draft and inspect the exact normalized payload. Deny or Escape cancels; Approve draft saves one private DRAFT. Nothing is published or sent to chat. `verifiedData` is the assignment parameter name and does not certify the text as true. Shared validation removes control/bidi formatting characters and renders content as plain text.

The current WebMCP API invokes tools with execute(input, {signal}). draftCommunityAppeal opens the real website approval dialog and waits; no POST occurs before explicit approval. When an older client actually supplies requestUserInteraction(callback), the same dialog runs inside that callback. There is no fabricated client, window.confirm substitution or auto-approval. Missing/failed application consent remains blocked. This application-level consent revision was explicitly authorized by the user because the original ModelContextClient API was removed; it does not claim support for the removed native consent method.

Reference: [WebMCP ModelContextClient removal](https://github.com/webmachinelearning/webmcp/pull/205).

Real Chrome 158 WebMCP verification used document.modelContext.getTools()/executeTool() and a temporary authenticated Firebase test session against the local API/MongoDB. Native execution opened the website dialog and waited: Approve sent one POST and stored one exact DRAFT; Deny, Escape, logout during review and unauthorized execution produced zero additional POSTs/drafts. Synthetic DOM approval clicks were ignored. Route exit removed the tools. The temporary account/draft were deleted and existing user data was preserved. Dialog layouts375/768/1440px and keyboard interaction passed without page errors. No screenshot files were created. This verifies native tool execution with application-level consent under the user's revised requirement, not the removed native consent API.

The backend derives author identity from a verified Firebase token and uses a unique authorId/idempotencyKey index initialized at startup. Same payload/key/author retries return the existing draft; conflicting reuse returns409. Concurrent identical requests were checked against an isolated MongoDB test instance. No public listing, publication or chat integration exists for private drafts.

Consent is enforced by the frontend agent/manual workflow. The backend does not independently attest human consent: a directly authenticated API client can create its own draft. DOM isTrusted checks discourage simple synthetic clicks and do not guarantee protection against browser automation. Aborting a fetch after POST cannot undo a committed write; uncertain submissions are reported without automatic retries.

`public/llms.txt` documents actual tools, endpoints, permissions and trust boundaries. `public/robots.txt` discourages private routes; both are copied into dist. They are crawler guidance, not authentication. No deployment domain or sitemap is invented.

Compatibility reference: [Chrome WebMCP API changes](https://developer.chrome.com/docs/ai/webmcp/updates).
