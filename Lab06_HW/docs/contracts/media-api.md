# Signed Direct Media Upload Contract

All endpoints require a verified Firebase Bearer token.

| Method | Endpoint | Purpose |
|---|---|---|
| POST | /api/v2/media/sign | Issue a presigned PUT URL |
| POST | /api/v2/media/complete | Verify and persist uploaded media |
| GET | /api/v2/media/:id | Retrieve an owned, verified media reference |
| POST | /api/v2/media/avatar | Secure multipart avatar upload |

## Acceptance Criteria

- JPEG, PNG and WebP only, maximum 5 MiB.
- Presigned PUT URLs expire after 300 seconds.
- Object keys and ownership are controlled by the server.
- Direct uploads use the file body, not FormData.
- Upload tickets cannot be modified or transferred to another user.
- Uploaded objects must pass storage metadata and signature checks.
- Unverified objects must not be published.
- Repeated completion requests must not duplicate media records.
- Multipart avatar uploads use native browser FormData.
- Normal direct uploads bypass application-server RAM.
- Storage credentials never enter frontend code.
