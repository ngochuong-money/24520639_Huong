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
