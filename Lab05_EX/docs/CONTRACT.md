# Lab 5 — Application Contract

## Current scope

Exercises 0.1, 0.2 and 1.1: shared application shell, pure reducer,
Split Context, navigation, theme switching, demo Evidence archive and local Reels.

Existing Lab 4 Gallery and Deck remain available at:
- /gallery
- /deck

## Routes

- /: Evidence archive with derived pagination, index route.
- /reels: local demo video feed.
- /chat: Chat shell.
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
