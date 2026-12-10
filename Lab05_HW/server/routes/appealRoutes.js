import { Router } from 'express';

import verifyFirebaseToken from
  '../middleware/verifyFirebaseToken.js';

import {
  appealSchema,
  idempotencyKeySchema,
} from '../validation/appealSchema.js';

import {
  createAppealDraft,
} from '../services/appealService.js';

export function createAppealRouter(
  authenticate = verifyFirebaseToken,
  createDraft = createAppealDraft
) {
  const router = Router();

  router.post(
    '/drafts',
    authenticate,

    async (req, res, next) => {
      const input =
        appealSchema.safeParse(req.body);

      const key =
        idempotencyKeySchema.safeParse(
          req.get('Idempotency-Key')
        );

      if (!input.success || !key.success) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_APPEAL',
            message:
              'Invalid appeal draft request.',
          },
        });
      }

      if (!req.user?.uid) {
        return res.status(401).json({
          success: false,
          error: {
            code: 'UNAUTHORIZED',
            message:
              'Authentication required.',
          },
        });
      }

      try {
        const result = await createDraft({
          ...input.data,

          authorId: req.user.uid,

          idempotencyKey: key.data,
        });

        return res
          .status(result.created ? 201 : 200)
          .json({
            success: true,

            data: {
              _id: result.draft._id,
              status: result.draft.status,
            },
          });
      } catch (error) {
        if ([404, 409].includes(error.status)) {
          return res
            .status(error.status)
            .json({
              success: false,
              error: {
                code: error.code,
                message: error.message,
              },
            });
        }

        next(error);
      }
    }
  );

  return router;
}

export default createAppealRouter();
