# Lab 5 — Evidence Hub

Exercise 0.1 builds on `Lab04_HW/HW1`, preserving the original Lab 4 directory.
React 19, React Router 7, Vite, Express 5, and Mongoose 8 are retained.

## Run locally

```sh
npm install
npm --prefix server install
npm run dev
```

The Evidence demo runs without environment variables or a backend. Evidence (`/`)
shows 13 clearly labeled demo records from `public/data/evidence.json`, with
loading/error/retry states and local pagination (6 or 12 items per page).
Reels (`/reels`) loads MongoDB records and endorsement counters through Express,
using three local demo MP4s with vertical snapping and Play/Pause/Mute controls.
Endorsements increment atomically and persist; another tab must refresh to read
new counts. Chat (`/chat`) provides Firebase Google sign-in and a Pusher room
client; authenticated history/send endpoints and a Change Stream broadcaster
are implemented on the server.
Unknown URLs render an accessible 404. Routes are lazy-loaded in shared layouts.

Reels playback, rapid scrolling and 60fps are pending owner browser checks.
If the clips contain speech, add verified WebVTT captions before the final audit.

The theme starts dark. The pure reducer holds only `theme`; separate state and
dispatch contexts expose it. The provider synchronizes the document theme in an
effect and restores the previous value on cleanup. Navigation comes from the URL.

## Preserved Lab 4 features

`/gallery` and `/deck` retain their existing interfaces, query parameters, and
API contracts. To use actual database data, copy `server/.env.example` to
`server/.env`, set `MONGODB_URI` to your MongoDB database, then run:

```sh
npm run seed
npm run dev:server
```

Vite proxies `/api` to port 5000. Never commit `.env` files or private credentials.
Public client placeholders live in `.env.example`; later Firebase/Pusher features
are outside this exercise. The new contracts are in [docs/CONTRACT.md](docs/CONTRACT.md).

## Verification

Signed-in Chat rooms register `sendSupportMessage` with shared message validation
and an application approval dialog showing the exact room/text. Approval sends
one authenticated POST; cancellation, room/user changes and unsupported interaction
APIs prevent sending. The tool requires the historical
[`requestUserInteraction(callback)` capability](https://webmachinelearning.github.io/webmcp/docs/proposal.html);
the current execution API does not provide it, so the tool refuses while manual
chat remains available. Native legacy consent and two-session delivery are not
verified. Dialog approval is not independent proof that the actor is human.
`public/llms.txt` describes both browser tools and their limits.

Evidence registers the read-only `searchEvidenceClips` WebMCP tool while its page
is mounted. It searches all loaded records, independent of pagination. The hook
uses the [current document API](https://developer.chrome.com/docs/ai/webmcp/imperative-api)
with AbortSignal cleanup and a legacy navigator fallback. Unsupported browsers
keep ordinary browsing. Native browser integration remains for owner checking;
mock registration tests do not establish native support.

For Chat, copy `.env.example` to the ignored `.env.local` and fill the Firebase
Web app values plus the public Pusher key/cluster. Enable Google sign-in and
authorize localhost in Firebase, then restart Vite (`npm.cmd run dev`). Never
place Pusher secrets or Firebase service-account keys in client configuration.
Missing configuration shows setup guidance, and failed sends preserve the draft.
Rooms use public Pusher channels, not confidential rooms.

The Chat backend needs an Atlas/replica-set URI plus Firebase service-account
credentials and Pusher app/key/secret/cluster in `server/.env`. It refuses startup
on standalone MongoDB or missing configuration. It opens one insert stream before
listening, retries Pusher publication three times and shuts down on terminal
stream failure. Run one backend instance. There is no durable broadcast outbox.
`npm.cmd run test:messages` uses mocked tokens/database; two-session delivery,
Slow 3G switching and real socket counts still need owner verification.
Keep any downloaded service account at the ignored `server/service-account.json`;
never commit credentials or paste private keys into chat.

The dependency override pins gRPC to a [patched version](https://github.com/advisories/GHSA-m9gg-hp2v-232j).

For Reels, set `MONGODB_URI` in the ignored `server/.env`, then run
`npm run seed:reels` and `npm run dev:server`. Reseeding preserves counters.
For the concurrency test, copy `server/.env.test.example` to `server/.env.test`,
configure a separate database ending in `_test`, then run `npm run test:endorse`.
The test removes only its own temporary records. Never commit either env file.

```sh
npm run test:client
npm run test:server
npm run lint
npm run build
```

The inherited `npm run test:api` suite additionally requires an explicitly
configured test database; it is not part of shell verification.

For the Evidence grid, check first/last-page controls, page-size changes, keyboard
navigation, 375/768/1440px layouts, loading on a slow connection, and retry after
blocking/unblocking the demo JSON request. In React DevTools Profiler, confirm
pagination updates EvidenceGrid without rendering ThemeToggle. Browser/DevTools
verification for Exercise 0.2 is pending the project owner's checks.

Check routing, themes, keyboard navigation, and responsive layouts manually in
the browser. Screenshots are captured by the project owner.

The skeleton is a loading foundation; CLS = 0, Lighthouse scores, and W3C Nu
validation have not been established for this exercise.
