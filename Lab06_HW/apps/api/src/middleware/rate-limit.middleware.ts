import { rateLimit } from "express-rate-limit";

import {
  getAuthenticatedUser,
} from "./auth.middleware.js";

const commonOptions = {
  windowMs: 60_000,

  standardHeaders: "draft-8" as const,

  legacyHeaders: false,

  message: {
    success: false,

    error: {
      code: "RATE_LIMIT_EXCEEDED",
      message: "Too many requests. Try again later.",
    },
  },
};

export const createGlobalLimiter = () => rateLimit({
  ...commonOptions,
  limit: 300,
});

export const authenticatedMutationLimiter =
  rateLimit({
    ...commonOptions,

    limit: 100,

    keyGenerator: req =>
      getAuthenticatedUser(req).id,
  });

export const mediaSigningLimiter =
  rateLimit({
    ...commonOptions,

    limit: 20,

    keyGenerator: req =>
      getAuthenticatedUser(req).id,
  });

export const avatarLimiter = rateLimit({
  ...commonOptions,

  limit: 5,

  keyGenerator: req =>
    getAuthenticatedUser(req).id,
});

export const aiLimiter = rateLimit({
  ...commonOptions,

  limit: 10,

  keyGenerator: req =>
    getAuthenticatedUser(req).id,
});
