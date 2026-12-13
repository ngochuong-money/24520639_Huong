# Exercise 1.1 — R2 storage contract

Storage services and the browser PUT helper are integrated with the Exercise 1.2
API, Firebase middleware and MongoDB startup. Form integration and progress
belong to Sprint 2. See [API contracts](../exercise-1.2/README.md).

## Configure R2

1. Open [Cloudflare Dashboard](https://dash.cloudflare.com/), select the account,
   then R2 Object Storage. Create a Standard bucket named `lab6-evidence-media`.
2. In R2 API token management, create a token with Object Read & Write permission
   scoped to this bucket. Store the Account ID, Access Key ID and Secret Access
   Key only in `server/.env`. The account API token itself is not the S3 secret.
3. Apply [config/r2.cors.json](config/r2.cors.json) in bucket Settings → CORS.
   Add the production frontend origin when deploying; no wildcard is needed.
4. For public **test images only**, enable Public Development URL in bucket
   Settings and put that HTTPS URL in `R2_PUBLIC_BASE_URL`. This exposes objects
   with known URLs, including staging objects in this demo bucket. Production
   needs private staging and controlled distribution of approved media.
5. Fill these existing entries in the ignored `server/.env`, then restart the
   server after configuration changes:

```dotenv
R2_ACCOUNT_ID=
R2_ACCESS_KEY_ID=
R2_SECRET_ACCESS_KEY=
R2_BUCKET_NAME=lab6-evidence-media
R2_PUBLIC_BASE_URL=
```

No R2 credentials belong in `VITE_*`, the browser bundle or Git.

## Media API contracts

Both endpoints require `Authorization: Bearer <Firebase ID token>`. The verified
token supplies the UID. Bodies are strict JSON; client-supplied `authorUid`,
`objectKey` and `mediaUrl` are rejected.

| Endpoint | Request | Response |
| --- | --- | --- |
| `POST /api/v2/media/sign` | `{ mimeType, size }` | `{ uploadId, uploadUrl, method: "PUT", headers: { "Content-Type": mimeType }, expiresAt }` |
| `POST /api/v2/media/complete` | `{ uploadId }` | `{ uploadId, mediaUrl, mimeType, size }` |

Allowed MIME types: JPEG, PNG, WebP. Size: 1–5,242,880 bytes. URLs expire after
300 seconds. Object keys use a hashed UID and server-generated UUID. Errors:
400 invalid metadata/body, 401 missing identity, 403 ownership mismatch,
404 unknown upload for this UID, 410 expired session. Provider failures must be
mapped to a sanitized API error by Task 6.

The browser sends the raw File using PUT directly to the signed R2 endpoint,
with its Content-Type. Content-Type and Content-Length are signed; the browser
sets Content-Length from the File. Never send multipart data, cookies or a
Firebase token to R2. The helper accepts an AbortSignal and rejects redirects.

Only `pending/evidence/...` is signed. Completion checks the upload record,
owner, expiry, HeadObject MIME/length/ETag, then conditionally copies that
version into the server-controlled final key and checks it again. MongoDB stores
metadata only. Repeated completed requests return the stored upload reference.

## Verification and remaining integration

The unit/service tests use synthetic credentials and mocked R2/MongoDB calls.
They check actual local SDK signing, ownership, metadata rejection, conditional
copy and binary transport. They do not prove real bucket CORS, R2 upload or
MongoDB persistence. Missing R2 settings are read lazily, so existing pages run.

HeadObject checks metadata; Exercise 1.2 also reads the inspected object version
and validates its binary signature before copying. Full image decoding, durable
concurrent completion, expired staging cleanup and private staging remain
production work. These are not claimed as verified here.

References: [presigned URLs](https://developers.cloudflare.com/r2/api/s3/presigned-urls/),
[S3 compatibility and conditional copy](https://developers.cloudflare.com/r2/api/s3/api/),
[AWS SDK v3](https://developers.cloudflare.com/r2/examples/aws/aws-sdk-js-v3/).
