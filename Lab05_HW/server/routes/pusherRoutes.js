import { Router } from 'express';
import { z } from 'zod';

import {
  getPusher,
} from '../config/pusher.js';

import {
  ROOM_IDS,
} from '../constants/rooms.js';

import verifyFirebaseToken from
  '../middleware/verifyFirebaseToken.js';

const allowedChannels = new Set(
  ROOM_IDS.map(
    (roomId) => `private-room-${roomId}`
  )
);

const authorizationSchema = z.object({
  socket_id: z
    .string()
    .regex(/^\d+\.\d+$/),

  channel_name: z
    .string()
    .min(1)
    .max(200),
}).strict();

export function createPusherRouter(
  authenticate = verifyFirebaseToken,
  getClient = getPusher
) {
  const router = Router();

  router.post(
    '/auth',
    authenticate,
    (req, res, next) => {
      try {
        const parsed =
          authorizationSchema.safeParse(
            req.body
          );

        if (!parsed.success) {
          return res.status(400).json({
            success: false,
            error: {
              code: 'INVALID_AUTH_REQUEST',
              message:
                'Invalid channel authorization request',
            },
          });
        }

        const {
          socket_id,
          channel_name,
        } = parsed.data;

        if (!allowedChannels.has(channel_name)) {
          return res.status(403).json({
            success: false,
            error: {
              code: 'CHANNEL_FORBIDDEN',
              message:
                'Channel access is not allowed',
            },
          });
        }

        const authorization =
          getClient().authorizeChannel(
            socket_id,
            channel_name
          );

        res.set('Cache-Control', 'no-store');

        return res.json(authorization);
      } catch (error) {
        next(error);
      }
    }
  );

  return router;
}

export default createPusherRouter();
