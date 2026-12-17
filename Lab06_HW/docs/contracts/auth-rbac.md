# Authentication & RBAC API Contract

## Identity

- Firebase issues ID tokens.
- The API verifies every protected request using Firebase Admin.
- Verified Firebase UID maps uniquely to a PostgreSQL user UUID.
- MongoDB document ownership uses the PostgreSQL user UUID.
- New users receive the USER role automatically.
- Roles must be obtained from PostgreSQL.

## Endpoints

### GET /api/v2/auth/me

Authorization: Bearer Firebase ID token.

Returns HTTP 200 with:

- id: internal user UUID.
- email: nullable email.
- roles: assigned roles.

### GET /api/v2/admin/audit

Required roles: MODERATOR or ADMIN.

Returns a maximum of 50 recent audit entries.

### POST /api/v2/admin/users/:id/roles

Required role: ADMIN.

Request body:

{
  "role": "MODERATOR"
}

Accepted elevated roles: MODERATOR, ADMIN.

The target ID must be a valid user UUID.

A successful new grant creates one audit record in the
same PostgreSQL transaction.

Repeated grants must not create duplicate role assignments
or duplicate audit entries.

## Error Responses

- 400: Invalid request.
- 401: Missing, invalid, expired, or revoked token.
- 403: Insufficient role permissions.
- 404: Target user does not exist.
- 503: Authentication services are not configured.
- 500: Unexpected server error.

## Audit Integrity

- Append-only audit records.
- No application update or delete endpoints.
- PostgreSQL triggers reject UPDATE, DELETE and TRUNCATE.
- Runtime database role cannot modify or delete audit rows.
- Index target_id and action_timestamp.
- Actor identity comes from verified authentication.

## Acceptance Criteria

- Unauthenticated requests return 401.
- USER cannot access moderation or role management.
- MODERATOR can view audit records but cannot grant roles.
- ADMIN can grant authorized roles.
- Repeated sign-in preserves the same internal user UUID.
- Concurrent role grants are duplicate-safe.
- MongoDB author identity matches the mapped PostgreSQL UUID.
- No passwords, Bearer tokens, or credentials enter audit logs.
