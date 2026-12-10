# API Contract

Base URL: /api/v2

## Endpoints

| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| GET | /health | No | Health check |
| GET | /reels | No | Evidence listing |
| GET | /reels/:id/telemetry | No | Telemetry data |
| GET | /reels/:id/ban-timeline | No | Ban timeline |
| PATCH | /reels/:id/endorse | Yes | Atomic endorsement |
| POST | /reels/:id/signatures | Yes | Appeal signature |
| GET | /rooms/:roomId/messages | Yes | Message history |
| POST | /rooms/:roomId/messages | Yes | Send message |
| POST | /appeals/drafts | Yes | Stage appeal |
| POST | /pusher/auth | Yes | Private channel authorization |

## Data Models

- EvidenceReel: title, videoUrl, playerTag, stage, fps,
  verticalRecoilDeg, syncOffsetMs, endorsements, timestamps.
- AppealSignature: reelId, voterHash, timestamps.
- Message: roomId, authorId, authorName, messageContent, timestamps.

## Validation

- Validate ObjectIds, room IDs, query parameters and request bodies.
- Verify Firebase Bearer tokens for protected endpoints.
- Derive user identity on the server.
- Validate message content and evidence references.

## Response Format

Success: { success: true, data: ... }

Error: { success: false, error: { code, message } }

## Status Codes

- 200: Success.
- 201: Created.
- 400: Invalid input.
- 401: Unauthorized.
- 403: Forbidden.
- 404: Not found.
- 409: Duplicate signature.
- 413: JSON payload exceeds the 100kb request limit.
- 429: Rate limit exceeded.
- 500: Internal server error.

## Backend Invariants

- Express 5 and Mongoose 8 async/await.
- Atomic $inc for endorsements.
- Unique compound index on reelId and voterHash.
- Transactional signature insertion and counter updates.
- Both endorsement endpoints reuse the same logic.
- Duplicate signatures return HTTP 409 without incrementing.
- Read-only agent endpoints limited to 100 requests/minute.
- Never expose secrets or internal stack traces.

## Evidence Data Contract

### GET /api/v2/reels

Optional query parameters:

- player: Himass | TanVuu
- stage: Day 1 | Day 2 | Investigation

Return all matching records in a stable order.

Client-side pagination is derived from the returned array.
Do not store visibleItems or totalPages in React state.

### GET /api/v2/reels/:id/telemetry

Return:

- reelId
- fps
- verticalRecoilDeg
- syncOffsetMs
- verificationStatus
- measurementMethod
- sourceUrl

Unknown measurements must be null.

### GET /api/v2/reels/:id/ban-timeline

Return chronological timeline entries containing:

- date
- title
- description
- sourceUrl

### Validation

- Invalid ObjectId: HTTP 400.
- Unsupported player or stage: HTTP 400.
- Unknown reel: HTTP 404.
- Empty listing: HTTP 200 with an empty array.

### Indexes

- Unique evidenceKey.
- playerTag + stage + createdAt.

### Data Provenance

- Every record must contain a source URL.
- Missing video URLs must remain null.
- Simulated telemetry must be explicitly labelled.
- Never present simulated measurements as factual evidence.

## Reel Playback and Telemetry Contract

### Playback

- Vertical feed uses 100dvh and scroll-snap-type: y mandatory.
- Each reel uses scroll-snap-align: start.
- Video uses object-fit: cover.
- IntersectionObserver threshold: 0.75.
- Off-screen videos must pause.
- Hidden browser tabs must pause playback.
- Handle rejected video.play() promises.
- Disconnect observers and pause videos on cleanup.
- Playback and mute controls must be keyboard accessible.

### Telemetry

- fps: number | null
- verticalRecoilDeg: number | null
- syncOffsetMs: number | null
- regionalVariance: number | null
- verificationStatus: verified | unverified | simulated

### Proposed Sync Thresholds

- NOMINAL: absolute sync offset <= 20 ms.
- MARGINAL: absolute sync offset > 20 and <= 50 ms.
- DESYNC: absolute sync offset > 50 ms.
- UNKNOWN: missing or invalid measurement.

These thresholds are application demonstration defaults.
They are not official tournament verification standards.

### Performance

- Animate the marquee with CSS keyframes and translate3d.
- Respect prefers-reduced-motion.
- Avoid JavaScript-driven frame-by-frame layout changes.
- Target smooth 60fps interaction.
- Preserve stable video and HUD dimensions.

## Atomic Endorsement Contract

### GET /api/v2/voter/session

Initialize a server-signed anonymous voter cookie.

Return HTTP 200.

### PATCH /api/v2/reels/:id/endorse

Create one endorsement for the current voter.

Return HTTP 200 on success.

### POST /api/v2/reels/:id/signatures

Create one appeal signature for the current voter.

Return HTTP 201 on success.

Both mutation endpoints must use the same endorsement service.

### Success Response

{
  "success": true,
  "data": {
    "reelId": "...",
    "endorsements": 101,
    "endorsed": true
  }
}

### Error Responses

- 400: Invalid reel identifier or unexpected request body.
- 401: Missing or invalid voter session.
- 403: Untrusted request origin.
- 404: Evidence reel not found.
- 409: Duplicate endorsement (MongoDB E11000).
- 500: Unexpected database or transaction failure.

### Identity and Consistency

- Derive voter identity on the server.
- Never trust client-provided voterHash.
- Unique compound index: { reelId: 1, voterHash: 1 }.
- Insert signature and increment counter in one transaction.
- Use atomic $inc for the counter.
- Duplicate requests must not increment the counter.
- Roll back both operations when a transaction fails.
- MongoDB replica set or sharded cluster is required.

### Client Behavior

- Initialize voter session before sending endorsements.
- Disable the endorsement button while a request is pending.
- Update the counter using the server response.
- Never increment the counter optimistically.
- Display duplicate and error feedback.
- Preserve the persisted counter after refresh.

Endorsement authentication in Task 5 uses the signed anonymous voter session instead of Firebase Bearer tokens. Clearing cookies or changing browsers creates a new voter identity. Firebase account identity is deferred to Task 6.

## Firebase Authentication and Messaging Contract

### Authentication

- Firebase v10+ modular SDK.
- Google OAuth authentication.
- Firebase ID tokens are sent using Authorization: Bearer.
- Verify tokens on the Express server using Firebase Admin.
- Derive author identity from verified token claims.
- Never trust client-provided authorId, authorName or role.
- Missing or invalid tokens return HTTP 401.
- Clean up authentication state listeners on unmount.

### Supported Rooms

- community-appeal-hub
- hen-ho-nhung-khong-yeu

### GET /api/v2/rooms/:roomId/messages

Authentication required.

Query parameters:
- limit: integer between 1 and 100, default 50.

Return HTTP 200 with messages ordered chronologically.

### POST /api/v2/rooms/:roomId/messages

Authentication required.

Request body:

{
  "messageContent": "Example message"
}

Return HTTP 201 with the persisted message.

### Message Model

- _id: ObjectId
- roomId: string
- authorId: verified Firebase UID
- authorName: verified Firebase display name
- messageContent: trimmed string, 1-1000 characters
- createdAt: timestamp
- updatedAt: timestamp

### Validation

- Reject unsupported rooms.
- Reject empty or whitespace-only messages.
- Reject messages longer than 1000 characters.
- Reject unexpected request fields.
- Reject invalid pagination parameters.
- Never return messages belonging to another room.

### Error Responses

- 400: Invalid request payload or query.
- 401: Missing, invalid or expired token.
- 404: Unsupported room.
- 429: Rate limit exceeded.
- 500: Unexpected server error.

### Lifecycle

- Abort obsolete message history requests.
- Prevent stale responses from updating another room.
- Deduplicate messages by _id.
- Clear private chat state when authentication changes.
- Realtime delivery will be implemented in Task 7.

## Pusher Private Channel Authorization

POST /api/v2/pusher/auth

Authentication:
Authorization: Bearer Firebase ID Token

Request body:
- socket_id: valid Pusher socket identifier
- channel_name: supported private room channel

Responses:
- 200: Pusher authorization payload
- 400: Invalid request payload
- 401: Missing or invalid Firebase ID token
- 403: Unsupported channel
- 500: Unexpected authorization failure

Return the native Pusher authorization payload without
wrapping it in the standard success/data envelope.

The server must never expose the Pusher app secret.

## Task 8: Evidence read quota and provenance

GET /reels, /reels/:id/telemetry and /reels/:id/ban-timeline share a 100 requests / 60 seconds / client IP quota, including invalid requests. Standard RateLimit headers; excess returns 429 and Retry-After:
`{"success":false,"error":{"code":"RATE_LIMIT_EXCEEDED","message":"Too many evidence requests. Try again later."}}`.
Endorsement and message routes are excluded.

Telemetry data adds playerTag, title and provenance `{sourceUrl, measurementMethod, verificationStatus}` while retaining existing fields.
Timeline retains its existing `data` array with date/title/description/sourceUrl. Additive top-level `meta` contains `{reelId, evidenceTimestamp, verificationStatus, provenance}`. evidenceTimestamp is a nullable ISO capture timestamp stored explicitly on EvidenceReel; existing evidence remains null. createdAt is upload time, never a capture-time substitute.
Malformed ID:400; missing evidence:404; database error:500 using existing safe error envelope. Native tools and human UI validate these exact response shapes and preserve provenance without fabricating measurements.

## Task 9: Private appeal drafts

POST /api/v2/appeals/drafts requires Authorization: Bearer Firebase ID token and Idempotency-Key: UUID. Strict body: {reelId: 24 hex ObjectId, verifiedData: string}. Normalize NFC, remove control/bidi formatting characters, trim; raw max4000, sanitized length20-2000. Only plain text; verifiedData is proposed text, not a claim of factual verification. Reject identity, approval, role and status fields.

Server derives authorId from verified UID; status is always DRAFT. Verify evidence exists. Unique index {authorId:1,idempotencyKey:1} is initialized before serving requests. Same UID/key/canonical payload returns the existing draft without writing, including concurrent retries. Different payload with same UID/key returns409. Different UIDs have independent keys. No publishing, chat sends or endorsement changes.

201 created / 200 identical retry: {success:true,data:{_id,status:"DRAFT"}}. 400 INVALID_APPEAL; 401 UNAUTHORIZED; 404 EVIDENCE_NOT_FOUND; 409 IDEMPOTENCY_CONFLICT; safe500 INTERNAL_ERROR. Draft contents and author identity are not returned to other users; no public list route.

Consent is enforced by the frontend agent workflow, not independently attested to the server. A directly authenticated API client can create its own draft. Client cancellation after POST may not undo a committed write; uncertain results must not trigger blind retries with new operation keys.

Task 9 compatibility revision: current native WebMCP execution may request explicit approval directly through the application dialog. The API payload, Firebase authentication, idempotency and frontend-only consent boundary above remain unchanged.

## Task 10: Production routing

Serve the frontend on Vercel and Express on Render, using an Atlas replica set. Frontend API calls use same-origin `/api/v2`; Vercel forwards `/api/:path*` to the configured Render HTTPS origin before SPA fallback. This preserves the existing HttpOnly Secure SameSite=Lax visitor cookie and does not require third-party cookies. CLIENT_URL must equal the final frontend origin; Firebase must authorize that domain. Pusher sockets continue connecting directly to Pusher.

Render reads PORT and binds0.0.0.0. TRUST_PROXY_HOPS explicitly configures the trusted proxy hop count (default0); use1 for Render's immediate edge and verify forwarded IP behavior after deployment. Evidence rate limiting stays100/IP/minute in one process. Never set unrestricted trust proxy or enable wildcard credentialed CORS. No new API routes or anonymous mutation privileges.

Production secrets live only in hosting environment settings. Atlas seeding uses the explicit lab05_homework database and only the existing public evidence/demo upserts; local private chats, drafts and signatures are not uploaded implicitly. Demo footage/HUD remain labeled simulated. Deploy verification must record actual URLs and results; do not claim deployment or original evidence verification before it occurs.

Production Mongoose8 security compatibility: require an explicit-host mongodb:// URI with TLS, avoiding the MongoDB6 driver SRV validation path (GHSA-qmhq-mh7j-xr7c). Reject timeoutMS configuration and do not use that experimental option (GHSA-77w5-j825-v4qm). These are documented advisory workarounds, not a patched-driver claim. A local configure-atlas helper may resolve only strictly validated Atlas hostnames and preserve known TXT connection options before writing the ignored production environment file; credentials are never printed.
