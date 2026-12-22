import { Router } from "express";
import { authenticatedMutationLimiter } from '../middleware/rate-limit.middleware.js';

import {
  createAppealSchema,
  appealResponseSchema,
} from "@s3t/shared";

import {
  authenticate,
  getAuthenticatedUser,
} from "../middleware/auth.middleware.js";

import type {
  AuthDependencies,
} from "../services/auth.types.js";

import {
  executeIdempotent,
} from "../services/idempotency.service.js";

import {
  Appeal,
} from "../models/appeal.model.js";

export function createAppealRouter(
  auth: AuthDependencies,
) {
  const router = Router();

  router.post(
    "/appeals/drafts",

    authenticate(auth), authenticatedMutationLimiter,

    async (req, res) => {
      const parsed =
        createAppealSchema.safeParse(req.body);

      if (!parsed.success) {
        res.status(400).json({
          message: "Invalid appeal draft",
        });

        return;
      }

      const user =
        getAuthenticatedUser(req);

      const input = parsed.data;

      const result =
        await executeIdempotent({
          userId: user.id,

          clientRequestId:
            input.clientRequestId,

          operation: "APPEAL_DRAFT",

          payload: input,

          schema: appealResponseSchema,

          execute: async session => {
            const [draft] = await Appeal.create(
              [
                {
                  ...input,
                  authorId: user.id,
                  status: "DRAFT",
                },
              ],

              { session },
            );

            if (!draft) {
              throw new Error(
                "Draft creation failed",
              );
            }

            return {
              id: String(draft._id),
              status: "DRAFT",
              clientRequestId:
                input.clientRequestId,
            };
          },
        });

      res.set('Cache-Control', 'no-store');
      res.status(201).json(result);
    },
  );

  return router;
}
