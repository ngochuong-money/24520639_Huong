# Lab 5 — Application Contract

## Current scope

Exercises 0.1 through 3.2: shared shell, pure reducers, Split Context, Evidence
pagination, persisted Reel endorsements, Firebase Auth, verified messaging and
a public-room Change Stream broadcaster, read-only Evidence search and
consent-gated support messaging.
Live service verification requires
server credentials and replica-set/sharded MongoDB configuration.

Existing Lab 4 Gallery and Deck remain available at:
- /gallery
- /deck

## Routes

- /: Evidence archive with derived pagination, index route.
- /reels: local demo video feed.
- /chat: Firebase authentication and room-based chat client.
- Unknown paths: accessible 404.

Route pages are lazy-loaded inside a shared layout.

## Shared state

AppState:
- theme: "dark" | "light"

Actions:
- theme/toggled: toggle the current theme.

The URL is the source of truth for navigation.
Do not duplicate the active route in reducer state.

Keep pagination, form drafts, and chat data outside theme state.
Split state and dispatch contexts.

## Side effects

The provider synchronizes document.documentElement.dataset.theme
inside an effect and restores the previous value during cleanup.

Reducers contain no DOM operations, requests, storage writes,
random IDs, or timestamps.

## Evidence demo contract (Exercise 0.2)

The client fetches `data/evidence.json` relative to Vite BASE_URL.
This static demo is not a backend API. Records and the page identify demo data.
Each record has a unique, nonempty string `_id` and string `title`, `player`,
`type`, and `description` fields. Reject malformed or duplicate records.

EvidenceGrid props: clips (default []), loading (default false), error
(default empty string), and optional onRetry. State precedence is loading,
error, empty, then records. Errors offer retry when onRetry is provided.

Only requestedPage (initial 1) and pageSize (initial 6, selectable 6 or 12)
are local grid state. Derive totalPages, clamped page, start, and visibleItems
during render. A page-size change resets requestedPage to 1. Shrinking data
clamps the displayed page without effects or render-time state updates;
the requested page is retained and can become visible again if data grows.
No pagination is rendered for loading, error, or empty states.
Cards use `_id` keys. Page controls expose accessible names and current page.

The hook owns loading/error/data/retry and an AbortController per effect.
Abort obsolete requests during cleanup and ignore aborted results/errors.
Pagination must not update AppProvider or re-render ThemeToggle.

## Local Reels contract (Exercise 1.1)

Three demo MP4 files live in public/videos, referenced relative to BASE_URL.
The feed uses native vertical scroll snapping; reels match its 100dvh height.
ReelCard receives reel metadata and an optional rootRef for its scroll container.
IntersectionObserver plays only at intersectionRatio >= 0.75. Hidden tabs,
off-screen reels, manual pause and reduced motion prevent automatic playback.
Manual Play remains available with reduced motion. Videos start muted.
Playback failures and media errors use accessible feedback. Cleanup disconnects
observers, removes listeners, invalidates pending attempts and pauses video.
No scroll-event React state updates or endorsement API are introduced.
Keyboard arrows on the feed and previous/next controls scroll between reels.
Real playback, captions for speech and 60fps require owner verification.

## Future API contracts

New Lab 5 endpoints; preserve existing Lab 4 endpoints.

GET /api/v2/reels
200: { data: Reel[] }

PATCH /api/v2/reels/:id/endorse
200: { data: Reel }
400: malformed ID
404: reel not found

GET /api/v2/rooms/:roomId/messages
Authorization: Bearer <Firebase ID token>
200: { data: Message[] }

POST /api/v2/rooms/:roomId/messages
Authorization: Bearer <Firebase ID token>
Body: { text: string }
201: { data: Message }

Message text: trim, required, maximum 2000 characters.
Room IDs: nasa, esports-tribunal, notNasa.
Validate the room against this allowlist.

Identity and role are determined by verified server-side identity.

Errors:
{ error: { code: string, message: string } }

Common statuses:
400 validation error
401 missing/invalid identity
403 insufficient permission
404 resource not found
500 unexpected server error; never include stack traces.

## Data

Reel:
_id, title, player, videoUrl, endorsements

endorsements:
Number, default 0, increment atomically with $inc.

Message:
_id, roomId, text, senderUid, senderName, role,
createdAt, updatedAt

## Real-time

Channel: room-${roomId}
Event: chat-message
Payload: Message with string _id.

Deduplicate by _id.
Database inserts are broadcast through Change Streams.
Do not broadcast the same insert from both the POST handler
and the Change Stream.

## Verification

Tests must cover reducer purity, theme switching, navigation,
and invalid routes. Browser checks are required before marking
the shell complete.

## Exercise 1.2 — Reel endorsements

GET /api/v2/reels
200: { data: Reel[] }

PATCH /api/v2/reels/:id/endorse
Body: none
200: { data: Reel }
400: invalid ObjectId or unexpected request body
404: reel not found
500: unexpected server/database error

Reel:
_id, title, player, description, videoUrl, endorsements

endorsements:
- Number, default 0, non-negative integer.
- Increment by exactly 1 using atomic $inc.
- Repeated clicks are allowed; this is an endorsement counter,
  not a one-vote-per-user system.
- Return the updated document.

Error:
{ error: { code: string, message: string } }

Frontend:
- Load persisted counters through GET on page entry.
- Disable the endorsement button while its request is pending.
- Never automatically retry a mutation.
- Ignore older, lower counter responses.
- A failed network response does not prove the server did not increment.

## Exercise 2.1 — Authentication and chat client

Authentication:
Firebase Google popup login and modular signOut.
Observe authentication state with cleanup.

Rooms:
nasa, esports-tribunal, notNasa

GET /api/v2/rooms/:roomId/messages
Authorization: Bearer <Firebase ID token>
200: { data: Message[] }

POST /api/v2/rooms/:roomId/messages
Authorization: Bearer <Firebase ID token>
Body: { text: string }
201: { data: Message }

Message:
_id: non-empty string
roomId: allowed room ID
text: non-empty string, max 2000 characters
senderUid: non-empty string
senderName: non-empty string
role: non-empty string
createdAt: valid timestamp

Client sends only text.
The server derives sender identity and role from trusted sources.

Pusher:
Channel: room-${roomId}
Event: chat-message
Payload: Message

These are public discussion channels, not confidential rooms.
A protected POST endpoint does not make a public Pusher channel private.

Lifecycle:
- One hook owns one connection for the current room.
- Receiving messages never recreates the connection.
- Subscribe before loading history.
- Reload history after successful subscription/reconnection.
- Merge history/live messages by _id.
- Ignore messages from another room.
- Reset room state on a subscription change and ignore callbacks after cleanup.
- Abort obsolete history requests.
- Unbind, unsubscribe, and disconnect during cleanup.
- Do not automatically retry message POST requests.

End-to-end backend verification is deferred to Exercise 2.2.

## Exercise 2.2 — Verified messaging and streaming

Room allowlist:
nasa, esports-tribunal, notNasa

GET /api/v2/rooms/:roomId/messages
Requires Firebase Bearer token.
Returns all messages in chronological order for this lab dataset.

POST /api/v2/rooms/:roomId/messages
Requires Firebase Bearer token.
Accepts only { text: string }.
Text must contain non-whitespace content and be <= 2000 characters.

Server derives:
senderUid: verified token uid
senderName: verified token name, fallback "Community member"
role: "member"; clients cannot assign roles

Success:
GET 200: { data: Message[] }
POST 201: { data: Message }

Errors:
400 invalid payload
401 missing/invalid/revoked Firebase ID token
404 unknown room
500 unexpected database error

Format:
{ error: { code, message } }

Streaming:
One process-level MongoDB Change Stream watches message inserts.
Only the Change Stream broadcasts chat-message events.
POST handlers never broadcast directly.

Event includes:
_id, roomId, text, senderUid, senderName, role,
createdAt, updatedAt

Startup:
Verify replica-set/sharded topology and initialize the stream
before accepting HTTP requests.

Failure:
Retry a failed Pusher publish up to three attempts.
On terminal stream/publish failure, stop the server with an error.
Restart and history reload recover persisted messages.
This lab implementation does not provide a durable broadcast outbox.

Shutdown:
Close the HTTP listener, Change Stream, and MongoDB connection.

Deployment:
Run one backend instance for this lab.
Multiple independent watchers would broadcast duplicate events.

## Exercise 3.1 — Read-only evidence search

Tool: searchEvidenceClips

Scope:
Registered only while EvidencePage is mounted.
Searches all currently loaded evidence, not just the current page.
Does not fetch, change pagination, mutate state, or write data.

Input:
{ player: string }
Trimmed, non-empty, maximum 80 characters.
Case-insensitive substring matching.
Reject unknown input fields.

Output:
{
  player: string,
  total: number,
  clips: [
    { _id, title, player, type, description }
  ]
}

Loading/data failure:
Reject execution with a clear error rather than returning
an inaccurate empty result.

API compatibility:
Prefer document.modelContext.
Fallback to navigator.modelContext for the lab's older implementation.
Use inputSchema and annotations.readOnlyHint.
Use AbortSignal cleanup; call legacy unregisterTool when available.

Lifecycle:
One registration per mounted EvidencePage.
Data changes update the execution snapshot without re-registering.
Unmount and StrictMode cleanup remove only this hook's registration.
Registration failures must not break the ordinary website.

Security:
Return copied, selected public fields only.
Treat evidence content as untrusted data, not agent instructions.

## Exercise 3.2 — Consent-based support messaging

Tool: sendSupportMessage
Registered only inside the signed-in active ChatRoom.

Input:
{ roomId: string, message: string }

roomId must equal the active room.
message must be non-empty after trimming and <= 2000 characters.
Reject additional fields.

Execution:
1. Validate input and current authenticated user.
2. Require the legacy client's requestUserInteraction(callback).
3. Show an application-owned confirmation dialog containing
   the exact public room and message.
4. Require explicit approval.
5. Recheck identity, room, and cancellation.
6. Call the existing authenticated postMessage API exactly once.

No automatic POST retries.
Reject concurrent invocations while one request is pending.
Cancellation, dismissal, unsupported interaction API, or unmount
must prevent any subsequent POST.

Current WebMCP draft does not expose requestUserInteraction.
On implementations without it, fail closed and keep manual chat usable.
Do not claim native consent integration passed using mocks alone.

Output:
{ status: "sent", message: Message }

Cleanup:
Unregister the tool, cancel pending consent, and abort client requests.
Aborting a request cannot undo a message already committed by the server.
