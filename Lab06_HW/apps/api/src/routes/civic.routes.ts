import { authenticatedMutationLimiter } from "../middleware/rate-limit.middleware.js";
import { Router, type RequestHandler } from "express";
import { z } from 'zod';
import { demoRecoilSignal } from '@s3t/shared';
import type Pusher from "pusher";

import {
  createDossierSchema,
  createReelSchema,
  dossierSchema,
  reelSchema,
  postIdSchema,
  reelMediaKeySchema,
} from "@s3t/shared";

import {
  authenticate,
  getAuthenticatedUser,
  requireRoles,
} from "../middleware/auth.middleware.js";

import type { AuthDependencies } from "../services/auth.types.js";

import {
  Dossier,
  Reel,
  Post,
} from "../models/domain.models.js";

import {
  getPetition,
  signPetition,
} from "../services/petition.service.js";

type DossierRecord = {
  _id: unknown;
  title: string;
  summary: string;
  category?: string | null;
  postId?: unknown;
  verificationStatus: string;
  createdAt: Date;
};

function toDossier(document: DossierRecord) {
  return dossierSchema.parse({
    id: String(document._id),
    title: document.title,
    summary: document.summary,
    category: document.category ?? "COMMUNITY",
    ...(document.postId
      ? { postId: String(document.postId) }
      : {}),
    verificationStatus: document.verificationStatus,
    createdAt: document.createdAt.toISOString(),
  });
}

function visibleDossiers(userId?: string) {
  return {
    $or: [
      {
        verificationStatus: {
          $in: ["UNVERIFIED", "VERIFIED"],
        },
      },
      ...(userId ? [{ authorId: userId }] : []),
    ],
  };
}

export function createCivicRouter(
  auth: AuthDependencies,
  pusher?: Pusher,
) {
  const router = Router();
  const requireAuth = authenticate(auth);

  const optionalAuth: RequestHandler = (req, res, next) => {
    if (req.get("Authorization")) {
      return requireAuth(req, res, next);
    }

    return next();
  };

  router.use(['/reels', '/dossiers', '/petition'], (_request, response, next) => {
    response.set('Cache-Control', 'no-store');
    next();
  });

  router.get('/evidence/search', async (req, res) => {
    const input = z.object({
      query: z.string().trim().min(1).max(100),
      limit: z.coerce.number().int().min(1).max(20),
    }).safeParse(req.query);
    if (!input.success) {
      res.status(400).json({ message: 'Invalid search parameters' });
      return;
    }
    const literal = input.data.query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const reels = await Reel.find({
      mediaKey: { $in: reelMediaKeySchema.options },
      title: { $regex: literal, $options: 'i' },
    }).sort({ createdAt: -1 }).limit(input.data.limit).lean();
    res.json(reels.map(reel => ({ id: String(reel._id), title: reel.title, verificationStatus: 'UNVERIFIED' })));
  });

  router.get('/reels/:id/telemetry', async (req, res) => {
    const id = postIdSchema.safeParse(req.params.id);
    if (!id.success) {
      res.status(400).json({ message: 'Invalid reel ID' });
      return;
    }
    const reel = await Reel.findOne({ _id: id.data, mediaKey: { $in: reelMediaKeySchema.options } }).lean();
    if (!reel) {
      res.status(404).json({ message: 'Public reel not found' });
      return;
    }
    res.json({
      reelId: id.data,
      source: 'SIMULATED',
      samples: demoRecoilSignal.map((recoil, index) => ({ time: index / 2, recoil })),
    });
  });

  // Reels

  router.get("/reels", async (_req, res) => {
    const reels = await Reel.find({
      mediaKey: { $in: reelMediaKeySchema.options },
    })
      .sort({ createdAt: -1 })
      .limit(30)
      .lean();

    res.json(
      reels.map((reel) =>
        reelSchema.parse({
          id: String(reel._id),
          title: reel.title,
          mediaKey: reel.mediaKey,
        }),
      ),
    );
  });

  router.post(
    "/reels",
    requireAuth, authenticatedMutationLimiter,
    requireRoles("MODERATOR", "ADMIN"),
    async (req, res) => {
      const input = createReelSchema.safeParse(req.body);

      if (!input.success) {
        res.status(400).json({
          message: "Invalid reel data",
        });
        return;
      }

      const reel = await Reel.create({
        ...input.data,
        authorId: getAuthenticatedUser(req).id,
      });

      res.status(201).json(
        reelSchema.parse({
          id: String(reel._id),
          title: reel.title,
          mediaKey: reel.mediaKey,
        }),
      );
    },
  );

  // Dossiers

  router.get("/dossiers", optionalAuth, async (req, res) => {
    const dossiers = await Dossier.find(
      visibleDossiers(req.authUser?.id),
    )
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    res.json(dossiers.map(toDossier));
  });

  router.get(
    "/dossiers/:id",
    optionalAuth,
    async (req, res) => {
      const id = postIdSchema.safeParse(req.params.id);

      if (!id.success) {
        res.status(400).json({
          message: "Invalid dossier ID",
        });
        return;
      }

      const dossier = await Dossier.findOne({
        _id: id.data,
        ...visibleDossiers(req.authUser?.id),
      }).lean();

      if (!dossier) {
        res.status(404).json({
          message: "Dossier not found",
        });
        return;
      }

      res.json(toDossier(dossier));
    },
  );

  router.post("/dossiers", requireAuth, authenticatedMutationLimiter, async (req, res) => {
    const input = createDossierSchema.safeParse(req.body);

    if (!input.success) {
      res.status(400).json({
        message: "Invalid dossier data",
      });
      return;
    }

    const userId = getAuthenticatedUser(req).id;

    if (input.data.postId) {
      const post = await Post.exists({
        _id: input.data.postId,
        authorId: userId,
      });

      if (!post) {
        res.status(404).json({
          message: "Owned evidence post not found",
        });
        return;
      }
    }

    const dossier = await Dossier.create({
      ...input.data,
      authorId: userId,
      verificationStatus: "SUBMITTED",
    });

    res.status(201).json(toDossier(dossier));
  });

  // Community petition

  router.get("/petition", optionalAuth, async (req, res) => {
    res.json(await getPetition(req.authUser?.id));
  });

  router.post("/petition/sign", requireAuth, authenticatedMutationLimiter, async (req, res) => {
    const userId = getAuthenticatedUser(req).id;

    res.json(await signPetition(userId, pusher));
  });

  return router;
}
