import type {
  Request,
  RequestHandler,
} from 'express';

import type {
  Role,
  SessionUser,
} from '@s3t/shared';

import type {
  AuthDependencies,
} from '../services/auth.types.js';

declare module 'express-serve-static-core' {
  interface Request {
    authUser?: SessionUser;
  }
}

export function getAuthenticatedUser(
  request: Request,
): SessionUser {
  if (!request.authUser) {
    throw new Error(
      'Authentication middleware is required',
    );
  }

  return request.authUser;
}

export function authenticate(
  dependencies: AuthDependencies,
): RequestHandler {
  return async (request, response, next) => {
    const header = request.get('authorization');

    const match = header?.match(
      /^Bearer ([^\s]+)$/i,
    );

    const token = match?.[1];

    if (!token) {
      response.status(401).json({
        success: false,

        error: {
          code: 'UNAUTHENTICATED',
          message: 'Authentication is required',
        },
      });

      return;
    }

    const identity =
      await dependencies.verifyToken(token);

    if (!identity) {
      response.status(401).json({
        success: false,

        error: {
          code: 'INVALID_TOKEN',
          message: 'Invalid or expired session',
        },
      });

      return;
    }

    request.authUser =
      await dependencies.resolveIdentity(identity);

    next();
  };
}

export function requireRoles(
  ...allowedRoles: Role[]
): RequestHandler {
  return (request, response, next) => {
    if (!request.authUser) {
      response.status(401).json({
        success: false,

        error: {
          code: 'UNAUTHENTICATED',
          message: 'Authentication is required',
        },
      });

      return;
    }

    const allowed = request.authUser.roles.some(
      (role) => allowedRoles.includes(role),
    );

    if (!allowed) {
      response.status(403).json({
        success: false,

        error: {
          code: 'FORBIDDEN',
          message: 'Insufficient permissions',
        },
      });

      return;
    }

    next();
  };
}
