import { authenticatedMutationLimiter } from "../middleware/rate-limit.middleware.js";
import { Router } from "express";

import {
  matchSchema,
  matchIdSchema,
  standingsSchema,
} from "@s3t/shared";

import {
  authenticate,
  requireRoles,
} from "../middleware/auth.middleware.js";

import type {
  AuthDependencies,
} from "../services/auth.types.js";

import {
  getFootballDashboard,
  updateMatch,
  updateStandings,
} from "../services/football.service.js";

export function createFootballRouter(
  auth: AuthDependencies,
) {
  const router = Router();

  const requireAuth = authenticate(auth);

  const requireEditor = requireRoles(
    "MODERATOR",
    "ADMIN",
  );

  router.get(
    "/football/dashboard",
    async (_req, res) => {
      res.set("Cache-Control", "no-store");

      res.json(
        await getFootballDashboard(),
      );
    },
  );

  router.put(
    "/football/matches/:id",
    requireAuth, authenticatedMutationLimiter,
    requireEditor,

    async (req, res) => {
      const id = matchIdSchema.safeParse(
        req.params.id,
      );

      const input = matchSchema.safeParse(
        req.body,
      );

      if (
        !id.success ||
        !input.success ||
        id.data !== input.data.id
      ) {
        res.status(400).json({
          message: "Invalid match update",
        });

        return;
      }

      res.json(
        await updateMatch(input.data),
      );
    },
  );

  router.put(
    "/football/standings",
    requireAuth, authenticatedMutationLimiter,
    requireEditor,

    async (req, res) => {
      const input = standingsSchema.safeParse(
        req.body,
      );

      if (!input.success) {
        res.status(400).json({
          message: "Invalid standings update",
        });

        return;
      }

      res.json(
        await updateStandings(input.data),
      );
    },
  );

  return router;
}
