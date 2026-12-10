import { Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';

import EvidenceReel from '../models/EvidenceReel.js';
import { requireTrustedOrigin, requireVoterIdentity } from '../middleware/voterIdentity.js';
import { endorseReel, EndorsementError } from '../services/endorsementService.js';

import { evidenceRateLimiter } from '../middleware/evidenceRateLimiter.js';

const router = Router();
// Run before router.param validation, sharing one quota across all read routes.
router.use((req, res, next) => {
  if (['GET', 'HEAD'].includes(req.method) && (
    req.path === '/' || /^\/[^/]+\/(telemetry|ban-timeline)\/?$/i.test(req.path)
  )) return evidenceRateLimiter(req, res, next);
  next();
});

function provenance(reel) {
  return {
    sourceUrl: reel.sourceUrl,
    measurementMethod: reel.measurementMethod,
    verificationStatus: reel.verificationStatus,
  };
}

const filterSchema = z.object({
  player: z.enum(['Himass', 'TanVuu']).optional(),
  stage: z.enum([
    'Day 1',
    'Day 2',
    'Investigation',
  ]).optional(),
}).strict();

function sendError(res, status, code, message) {
  return res.status(status).json({
    success: false,
    error: { code, message },
  });
}

router.get('/', async (req, res, next) => {
  try {
    const result = filterSchema.safeParse(req.query);

    if (!result.success) {
      return sendError(
        res, 400, 'INVALID_FILTER',
        'Unsupported player or stage filter'
      );
    }

    const filter = {};

    if (result.data.player) {
      filter.playerTag = result.data.player;
    }

    if (result.data.stage) {
      filter.stage = result.data.stage;
    }

    const reels = await EvidenceReel
      .find(filter)
      .sort({ createdAt: -1, _id: 1 })
      .lean()
      .exec();

    return res.status(200).json({
      success: true,
      data: reels,
    });
  } catch (error) {
    next(error);
  }
});

router.param('id', (req, res, next, id) => {
  if (!mongoose.isObjectIdOrHexString(id)) {
    return sendError(
      res, 400, 'INVALID_ID',
      'Invalid evidence identifier'
    );
  }

  next();
});

router.get('/:id/telemetry', async (req, res, next) => {
  try {
    const reel = await EvidenceReel
      .findById(req.params.id)
      .lean()
      .exec();

    if (!reel) {
      return sendError(
        res, 404, 'NOT_FOUND',
        'Evidence reel not found'
      );
    }

    return res.json({
      success: true,
      data: {
        reelId: reel._id,
        playerTag: reel.playerTag,
        title: reel.title,
        provenance: provenance(reel),
        fps: reel.fps,
        verticalRecoilDeg: reel.verticalRecoilDeg,
        syncOffsetMs: reel.syncOffsetMs,
        regionalVariance: reel.regionalVariance ?? null,
        verificationStatus: reel.verificationStatus,
        measurementMethod: reel.measurementMethod,
        sourceUrl: reel.sourceUrl,
      },
    });
  } catch (error) {
    next(error);
  }
});

router.get('/:id/ban-timeline', async (req, res, next) => {
  try {
    const reel = await EvidenceReel
      .findById(req.params.id)
      .lean()
      .exec();

    if (!reel) {
      return sendError(
        res, 404, 'NOT_FOUND',
        'Evidence reel not found'
      );
    }

    const timeline = [...reel.banTimeline].sort(
      (a, b) => new Date(a.date) - new Date(b.date)
    );

    return res.json({
      success: true,
      data: timeline,
      meta: {
        reelId: reel._id,
        evidenceTimestamp: reel.evidenceTimestamp ?? null,
        verificationStatus: reel.verificationStatus,
        provenance: provenance(reel),
      },
    });
  } catch (error) {
    next(error);
  }
});

function handleEndorsement(successStatus) {
  return async function endorsementHandler(
    req,
    res,
    next
  ) {
    try {
      const body = req.body ?? {};

      if (
        typeof body !== 'object' ||
        Array.isArray(body) ||
        Object.keys(body).length > 0
      ) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_REQUEST_BODY',
            message: 'Endorsement body must be empty',
          },
        });
      }

      const result = await endorseReel({
        reelId: req.params.id,
        voterHash: req.voterHash,
      });

      return res.status(successStatus).json({
        success: true,
        data: result,
      });
    } catch (error) {
      if (error instanceof EndorsementError) {
        return res.status(error.status).json({
          success: false,
          error: {
            code: error.code,
            message: error.message,
          },
        });
      }

      next(error);
    }
  };
}

router.patch(
  '/:id/endorse',
  requireTrustedOrigin,
  requireVoterIdentity,
  handleEndorsement(200)
);

router.post(
  '/:id/signatures',
  requireTrustedOrigin,
  requireVoterIdentity,
  handleEndorsement(201)
);

export default router;
