import {
  auditLogsSchema,
  grantRoleResponseSchema,
} from '@s3t/shared';

import type {
  GrantRoleInput,
} from '@s3t/shared';

import {
  authenticatedRequest,
  getCurrentFirebaseUser,
} from '../auth/auth.service';

export function getAuditLogs(
  signal: AbortSignal,
) {
  return authenticatedRequest(
    getCurrentFirebaseUser(),
    '/admin/audit',
    auditLogsSchema,
    { signal },
  );
}

export function grantUserRole(
  targetId: string,
  body: GrantRoleInput,
) {
  return authenticatedRequest(
    getCurrentFirebaseUser(),

    `/admin/users/${
      encodeURIComponent(targetId)
    }/roles`,

    grantRoleResponseSchema,

    {
      method: 'POST',

      headers: {
        'Content-Type': 'application/json',
      },

      body: JSON.stringify(body),
    },
  );
}
