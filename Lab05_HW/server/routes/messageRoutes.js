import { Router } from 'express';
import { z } from 'zod';
import rateLimit from 'express-rate-limit';

import Message from '../models/Message.js';

import {
  isValidRoom,
} from '../constants/rooms.js';

import verifyFirebaseToken from
  '../middleware/verifyFirebaseToken.js';

const messageBodySchema = z.object({
  messageContent: z
    .string()
    .trim()
    .min(1)
    .max(1000),
}).strict();

const historyQuerySchema = z.object({
  limit: z
    .string()
    .regex(/^\d+$/)
    .transform(Number)
    .pipe(
      z.number().int().min(1).max(100)
    )
    .optional(),
}).strict();

function validateRoom(req, res, next) {
  if (!isValidRoom(req.params.roomId)) {
    return res.status(404).json({
      success: false,
      error: {
        code: 'ROOM_NOT_FOUND',
        message: 'Chat room does not exist',
      },
    });
  }

  next();
}

export function createMessageRouter(
  authenticate = verifyFirebaseToken
) {
  const router = Router();

  const sendLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 30,

    keyGenerator: (req) => req.user.uid,

    standardHeaders: 'draft-7',
    legacyHeaders: false,

    handler: (req, res) => {
      res.status(429).json({
        success: false,
        error: {
          code: 'RATE_LIMIT_EXCEEDED',
          message: 'Too many messages. Try again later.',
        },
      });
    },
  });

  router.get(
    '/:roomId/messages',
    authenticate,
    validateRoom,
    async (req, res, next) => {
      try {
        const parsed =
          historyQuerySchema.safeParse(req.query);

        if (!parsed.success) {
          return res.status(400).json({
            success: false,
            error: {
              code: 'INVALID_QUERY',
              message: 'Limit must be between 1 and 100',
            },
          });
        }

        const limit = parsed.data.limit ?? 50;

        const messages = await Message.find({
          roomId: req.params.roomId,
        })
          .sort({
            createdAt: -1,
            _id: -1,
          })
          .limit(limit)
          .lean()
          .exec();

        res.set('Cache-Control', 'no-store');

        return res.json({
          success: true,
          data: messages.reverse(),
        });
      } catch (error) {
        next(error);
      }
    }
  );

  router.post(
    '/:roomId/messages',
    authenticate,
    validateRoom,
    sendLimiter,
    async (req, res, next) => {
      try {
        const parsed =
          messageBodySchema.safeParse(req.body);

        if (!parsed.success) {
          return res.status(400).json({
            success: false,
            error: {
              code: 'INVALID_MESSAGE',
              message:
                'Provide only messageContent with 1-1000 characters',
            },
          });
        }

        const message = await Message.create({
          roomId: req.params.roomId,
          authorId: req.user.uid,
          authorName: req.user.name,
          messageContent:
            parsed.data.messageContent,
        });

        return res.status(201).json({
          success: true,
          data: message.toObject(),
        });
      } catch (error) {
        next(error);
      }
    }
  );

  return router;
}

export default createMessageRouter();
