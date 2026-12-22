import { authenticatedMutationLimiter } from "../middleware/rate-limit.middleware.js";
import { Router } from 'express';

import {
  grantRoleSchema,
  userIdSchema,
} from '@s3t/shared';

import {
  authenticate,
  requireRoles,
  getAuthenticatedUser,
} from '../middleware/auth.middleware.js';

import type {
  AuthDependencies,
} from '../services/auth.types.js';

export function createAdminRouter(
  dependencies: AuthDependencies,
) {
  const router = Router();

  router.get(
    '/audit',

    authenticate(dependencies),

    requireRoles('MODERATOR', 'ADMIN'),

    async (_request, response) => {
      const logs =
        await dependencies.getAuditLogs();

      response.status(200).json(logs);
    },
  );

  router.post(
    '/users/:id/roles',

    authenticate(dependencies), authenticatedMutationLimiter,

    requireRoles('ADMIN'),

    async (request, response) => {
      const id = userIdSchema.safeParse(
        request.params.id,
      );

      const body = grantRoleSchema.safeParse(
        request.body,
      );

      if (!id.success || !body.success) {
        response.status(400).json({
          success: false,

          error: {
            code: 'INVALID_INPUT',
            message: 'Invalid role assignment',
          },
        });

        return;
      }

      const actor =
        getAuthenticatedUser(request);

      const result =
        await dependencies.grantRole(
          actor.id,
          id.data,
          body.data.role,
        );

      if (!result) {
        response.status(404).json({
          success: false,

          error: {
            code: 'USER_NOT_FOUND',
            message: 'Target user does not exist',
          },
        });

        return;
      }

      response.status(200).json(result);
    },
  );

  return router;
}
