# Exercise 1.2 — Secure media and post API

Run `npm.cmd run dev` in `server/`, or build and use `npm.cmd start`.
Startup connects MongoDB and waits for unique indexes before listening.
`MONGODB_DB_NAME=lab06_ex` isolates Lab6 writes from existing Lab5 databases.
Backend environment settings remain ignored. Firebase Admin settings are reused
from Lab05_HW; the working MongoDB connection is reused from Lab05_EX.

## Contracts

Protected routes require a Firebase ID token in `Authorization: Bearer ...`.
The server verifies the signature, expiry and revocation status. All author
identities come from the verified token, never from request bodies.

| Method and path | Input | Success |
| --- | --- | --- |
| `GET /api/v2/health` | None | 200 service status |
| `GET /api/v2/posts` | Public; newest 100 | 200 JSON post array |
| `POST /api/v2/media/sign` | Strict JSON `{ mimeType, size }` | 200 signed PUT contract |
| `POST /api/v2/media/complete` | Strict JSON `{ uploadId }` | 200 verified media reference |
| `POST /api/v2/posts` | Strict JSON `{ caption, uploadId? }` | 201 post object |
| `POST /api/v2/media/avatar` | Multipart, one `avatar` file, no text fields | 201 `{ avatarUrl }` |

Only JPEG, PNG and WebP, 1 byte to 5 MiB. Signing expires after 300 seconds and
includes Content-Type and Content-Length. Main evidence bytes go directly to
R2. Only the optional avatar proxy uses bounded Multer memory storage.
JSON requests are limited to 32 KiB; media routes allow 20 requests/minute/IP.

Completion checks upload ownership, expiry and HEAD metadata. It downloads the
same ETag version with IfMatch, caps the read to the declared size, verifies the
binary signature with file-type, conditionally copies it and checks final
metadata/ETag. MIME metadata alone is insufficient.

Posts accept only completed uploads owned by the authenticated UID. The server
constructs the media URL, forces `verified: false` and saves metadata only.
Compound indexes order the feed; a sparse unique mediaUploadId index prevents
reusing an image session for multiple posts. A duplicate returns 409.
Pusher publishes `post-created` on `lab6-evidence-feed` after persistence. A
Pusher failure still returns 201 for the saved post; no durable outbox exists yet.

Errors: 400 malformed JSON/fields/MIME/size/binary, 401 missing or invalid token,
403 ownership mismatch, 404 unavailable owned upload/object or unknown endpoint,
409 duplicate upload usage, 410 expired upload session, 429 media rate limit,
500 sanitized unexpected failure. Responses never include stack traces or keys.

## Verification and limits

36 backend and 33 frontend tests pass. API tests use mocked authentication;
storage tests mock R2/MongoDB and validate real SDK signing locally.
A separate live smoke test used one temporary Firebase user and the isolated
lab06_ex database. It passed real token verification, R2 PUT/completion,
MongoDB persistence/history, Pusher delivery, duplicate uploadId rejection and
valid/forged avatar handling. Test account, records and R2 objects were removed.
The 300-second signature value was verified; no five-minute expiry wait ran.

Task 7 supplies form/progress integration. Moderator verification, durable Pusher
retry, full image decoding, private staging, concurrent completion and expired
object cleanup are outside this task's completed scope. Use test images in the
public development bucket.

Multer is pinned to 2.5.0, checked against the
[Express security release](https://expressjs.com/en/blog/2026-10-31-security-releases/).
The two inherited npm audit critical entries concern the MongoDB driver under
Mongoose 8. The proposed major Mongoose upgrade conflicts with the lab's version
constraint and has not been applied.
