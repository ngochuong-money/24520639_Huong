import { Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';

import EvidenceReel from '../models/EvidenceReel.js';

const router = Router();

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
    });
  } catch (error) {
    next(error);
  }
});

export default router;
