# Lab 5 — Application Contract

## Current scope

Exercise 0.1: shared application shell, pure reducer,
Split Context, navigation, and theme switching.

Existing Lab 4 Gallery and Deck remain available at:
- /gallery
- /deck

## Routes

- /: Evidence shell, index route.
- /reels: Reels shell.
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
