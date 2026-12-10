# Lab 5 Homework

React19/Vite Evidence Hub combines evidence filtering and vertical reels, atomic endorsements, Firebase-authenticated real-time rooms, and three browser WebMCP tools. Agent appeal drafting requires explicit approval in the website dialog. Demo road footage and synthetic HUD values are labeled SIMULATED; original player footage remains unverified.

Repository: https://github.com/ngochuong-money/24520639_Huong (application: `Lab05_HW`).
Production frontend: **https://24520639-huong.vercel.app** (Vercel). Backend API: **https://evidence-hub-24520639-api.onrender.com/api/v2/health** (Render free; first request after idle may take ~50s). Database: MongoDB Atlas, database `lab05_homework`.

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

The final command must produce no output. Backend integration tests use Supertest and an isolated mongodb-memory-server instance. Install MongoDB locally or let the test helper download its binary; the application database is never used. Frontend tests use Vitest, jsdom and Testing Library.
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

Demo reels use the user-provided Samplelib5s/10s360p downloads in `public/videos/demo-01.mp4` and `demo-02.mp4`. Run `npm --prefix server run seed:demo` in development to update the two existing demo records while retaining their IDs and endorsement counts. Source links point to the corresponding Samplelib downloads. Player/stage tags and HUD measurements are simulated and unrelated to this stock footage; these clips do not verify the original Himass/TanVuu evidence requirement.

## Production deployment (Task 10)

Use Node24. Vercel project root: `Lab05_HW`, frameworkVite, build`npm run build`, output`dist`. Set VITE_API_URL to `/api/v2` and the remaining public VITE_* configuration from `.env.example`. Render service settings are in `render.yaml` (Blueprint path`Lab05_HW/render.yaml`): root`Lab05_HW`, build`npm --prefix server ci --omit=dev`, start`npm --prefix server start`, free plan, one process, health`/api/v2/health`.

Before creating the final Vercel deployment, run `node scripts/configure-vercel.mjs ACTUAL_RENDER_HTTPS_ORIGIN` to generate `vercel.json` using the real service URL. Commit that configuration. Its first rewrite proxies `/api/*` to Render; its second provides SPA deep links. Local `vite preview` also proxies `/api` to the local backend for checking a build with relative API URLs.

Use Atlas with database`lab05_homework`, a database user with appropriate access and a network allowlist covering the backend's outbound addresses. Keep Atlas URI, Firebase Admin key, Pusher secret and both random voter secrets only in Render environment variables. Set NODE_ENV=production, TRUST_PROXY_HOPS=1 for Render's immediate edge and CLIENT_URL to the exact final Vercel origin. Verify proxy IP behavior after deployment. Keep credentials out of GitHub and VITE_* variables. Authorize the deployed frontend hostname in Firebase Authentication; do not add a wildcard or put an Admin key on Vercel.

Seed only public evidence/demo records with the existing upsert scripts against the explicitly selected Atlas homework database. Demo seeding is development-only: use a separate one-off local seed process with NODE_ENV=development, never change the live production server to development. Existing local private messages, drafts and signatures are not migrated implicitly.

Free Render instances may sleep; the first request can be slow. Evidence rate limits and Change Stream resume state are process-local. Run one backend instance; multi-instance coordination is outside this homework. A fetch cancelled after submission cannot roll back a committed draft.

Before calling delivery complete, verify the published URL, refresh `/reels`/`/copilot`/`/chat` directly, Firebase login, signed visitor cookie/endorsement, live room isolation, all three WebMCP tools with approval/denial, and secret protection. `llms.txt`/`robots.txt` are discovery guidance rather than access control. The user captures submission screenshots; no screenshot files are generated by this workflow.

## Code and contract references

The following two-column map supports the Slides30-32 code discussion. The original slide pages were not supplied, so slide-specific labels must be cross-checked against the course handout.

| Contract / requirement | Implementation |
| --- | --- |
| Pure reducers, split contexts, derived pagination | `src/context/AppProvider.jsx`, `src/context/appReducer.js`, `src/utils/evidencePagination.js` |
| Vertical reel ownership and telemetry | `src/hooks/useReelPlayback.js`, `src/components/ReelCard.jsx`, `src/components/RecoilTelemetryHud.jsx` |
| Atomic idempotent endorsement | `server/services/endorsementService.js`, `server/models/AppealSignature.js` |
| Authenticated messages and Change Stream events | `server/middleware/verifyFirebaseToken.js`, `server/routes/messageRoutes.js`, `server/services/messageChangeStream.js`, `docs/EVENT_CONTRACT.md` |
| One socket, active room, cancellation and deduplication | `src/hooks/useRealtimeRoom.js`, `src/config/pusher.js`, `src/context/chatReducer.js` |
| Read-only tool validation and provenance | `src/services/evidenceToolkit.js`, `src/webmcp/evidenceTools.js`, `docs/WEBMCP_CONTRACT.md` |
| Approval before one private draft | `src/webmcp/appealTool.js`, `src/hooks/useAppealConsent.js`, `src/services/appealService.js`, `server/services/appealService.js` |
| API validation, production routing, configuration | `docs/API_CONTRACT.md`, `server/app.js`, `render.yaml`, `scripts/configure-vercel.mjs` |

## Local final QA status

Production-build Lighthouse checks on `/reels`, `/copilot` and `/chat` measured Accessibility100 and Best Practices100 each. Nu HTML validation passed for all three rendered pages after removing redundant aria-disabled from the disabled Review button. Dark/light layouts were checked at375/768/1440px without horizontal overflow; accessibility landmarks/headings were present. The brand touch area was increased to44px and result links reserve44px.

On this Chrome158 machine, a360-frame Reels scrolling sample after media loading measured average16.99ms, p9517ms and maximum66.6ms (two intervals above33.4ms). A cold sample measured18.56ms average with a283.2ms outlier. This supports the60fps interaction target after loading, not a guarantee of constant60fps on all hardware/networks. Original evidence footage remains pending under Task3. Online deployment and Atlas connectivity were verified on 2026-12-10 (health, CORS origin, direct deep links, `/api` proxy); interactive production user flows are checked separately.

Backend audit still reports the MongoDB6/Mongoose8 advisory chain. The deployment keeps the assignment's Mongoose8: production rejects SRV URIs, requires TLS and rejects timeoutMS. These apply the advisory's documented workarounds (explicit hosts, no experimental timeoutMS); they do not make npm audit report zero. Before uploading server/.env.production, run `node server/scripts/configure-atlas.js` to resolve and strictly validate the configured Atlas targets into an explicit-host URI without printing credentials. The backend never passes timeoutMS in client/db/collection options.

Final local checks:50 backend tests and111 frontend tests passed, plus one focused production-URI guard test after the database security review; ESLint and the production build passed. Frontend Firebase was updated to13.5.0 and its npm audit reported zero vulnerabilities. The backend advisory workarounds above remain necessary under the assignment's Mongoose8 constraint. Production deployment is not yet verified.
