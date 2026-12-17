# Health API contract

`GET /api/v2/health` is public and returns HTTP 200 with the shared `healthResponseSchema` payload.

```json
{
  "status": "ok",
  "service": "s3t-pulse-api",
  "timestamp": "2026-12-17T00:00:00.000Z"
}
```

`status` and `service` are literal values. `timestamp` must be an ISO 8601 datetime.
The endpoint reports application liveness. Local development works with an empty MongoDB URI.
Production startup requires a database connection. Database readiness is outside this endpoint's contract.

Unknown API routes return HTTP 404 with this payload.

```json
{
  "success": false,
  "error": { "code": "NOT_FOUND", "message": "Route not found" }
}
```

Responses must omit credentials, connection strings, environment variables and internal stack traces.
Use Helmet security headers, a configured CORS origin and bounded JSON request bodies.

Verification uses shared-schema tests, Supertest health/404/header tests and Playwright browser connectivity checks.
