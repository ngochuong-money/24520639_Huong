import { Router } from 'express';

import {
  authenticate,
  getAuthenticatedUser,
} from '../middleware/auth.middleware.js';

import type {
  AuthDependencies,
} from '../services/auth.types.js';

export function createAuthRouter(
  dependencies: AuthDependencies,
) {
  const router = Router();

  router.get(
    '/me',

    authenticate(dependencies),

    (request, response) => {
      response.status(200).json(
        getAuthenticatedUser(request),
      );
    },
  );

  return router;
}
