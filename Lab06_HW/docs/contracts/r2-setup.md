# R2 setup for Task 4

Use a private R2 bucket for S3T Pulse. Set the four R2 variables in apps/api/.env with credentials limited to object read and write access on that bucket. A separate 32-byte hexadecimal MEDIA_TICKET_SECRET is required.

Configure bucket CORS in the Cloudflare dashboard with the following policy. Add the actual frontend origin before deployment.

```json
[
  {
    "AllowedOrigins": ["http://127.0.0.1:5173", "http://localhost:5173"],
    "AllowedMethods": ["PUT", "GET", "HEAD"],
    "AllowedHeaders": ["Content-Type", "If-None-Match"],
    "ExposeHeaders": ["ETag"],
    "MaxAgeSeconds": 3600
  }
]
```

Create an expiration rule of one day for the prefix `staging/` only. Verified objects under `media/` must be retained. Failed database writes can leave verified orphan objects for later cleanup.

Sign in and open `/media` after starting the website. Check that the browser sends the PUT directly to R2, then completes verification through the API. Verify the three permitted formats, size limits, upload expiry, ownership, cancellation and retry using the real bucket in final QA.

References: [Cloudflare presigned URLs](https://developers.cloudflare.com/r2/api/s3/presigned-urls/), [S3 compatibility](https://developers.cloudflare.com/r2/api/s3/api/).
