import type {
  RequestHandler,
  Response,
} from "express";

import type {
  DecodedIdToken,
} from "firebase-admin/auth";

import {
  getFirebaseAuth,
} from "../config/firebase.config.js";

declare global {
  namespace Express {
    interface Locals {
      auth?: DecodedIdToken;
    }
  }
}

export const requireAuth: RequestHandler =
  async (req, res, next) => {
    const authorization =
      req.headers.authorization;

    const match = authorization?.match(
      /^Bearer\s+(\S+)$/i
    );

    const token = match?.[1];

    if (!token) {
      res.status(401).json({
        error: "Authentication required.",
      });

      return;
    }

    const auth = getFirebaseAuth();

    try {
      const decodedToken =
        await auth.verifyIdToken(token, true);

      res.locals.auth = decodedToken;
    } catch {
      res.status(401).json({
        error: "Invalid or expired token.",
      });

      return;
    }

    next();
  };

export function getAuthenticatedUser(
  res: Response
): DecodedIdToken {
  const user = res.locals.auth;

  if (!user) {
    throw new Error(
      "Authentication middleware is missing."
    );
  }

  return user;
}
