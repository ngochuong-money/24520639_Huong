import { Router } from 'express';

import type {
  ErrorRequestHandler,
} from 'express';

import multer from 'multer';

import { rateLimit } from 'express-rate-limit';

import {
  MAX_IMAGE_BYTES,
  signMediaSchema,
  completeMediaSchema,
  userIdSchema,
} from '@s3t/shared';

import {
  authenticate,
  getAuthenticatedUser,
} from '../middleware/auth.middleware.js';

import type {
  AuthDependencies,
} from '../services/auth.types.js';

import type {
  MediaService,
} from '../services/media.service.js';

import {
  MediaError,
} from '../services/media-security.js';

export function createMediaRouter(
  auth: AuthDependencies,
  media: MediaService,
) {
  const router = Router();

  const avatarUpload = multer({
    storage: multer.memoryStorage(),

    limits: {
      fileSize: MAX_IMAGE_BYTES + 1,
      files: 1,
      fields: 0,
      parts: 2,
    },
  });

  router.use(
    rateLimit({
      windowMs: 60_000,
      limit: 60,
      standardHeaders: true,
      legacyHeaders: false,
    }),

    authenticate(auth),
  );

  router.post('/sign', async (request, response) => {
    const input = signMediaSchema.safeParse(
      request.body,
    );

    if (!input.success) {
      throw new MediaError(
        400,
        'INVALID_UPLOAD',
        'Allowed formats: JPEG, PNG, WebP. Maximum 5 MB.',
      );
    }

    const user = getAuthenticatedUser(request);

    response.set('Cache-Control', 'no-store');

    response.status(200).json(
      await media.sign(user.id, input.data),
    );
  });

  router.post('/complete', async (request, response) => {
    const input = completeMediaSchema.safeParse(
      request.body,
    );

    if (!input.success) {
      throw new MediaError(
        400,
        'INVALID_TICKET',
        'Upload ticket is required',
      );
    }

    const user = getAuthenticatedUser(request);

    response.set('Cache-Control', 'no-store');

    response.status(200).json(
      await media.complete(
        user.id,
        input.data.ticket,
      ),
    );
  });

  router.post(
    '/avatar',

    rateLimit({
      windowMs: 60_000,
      limit: 5,
      standardHeaders: true,
      legacyHeaders: false,
    }),

    avatarUpload.single('avatar'),

    async (request, response) => {
      const user = getAuthenticatedUser(request);

      if (!request.file) {
        throw new MediaError(
          400,
          'FILE_REQUIRED',
          'Avatar file is required',
        );
      }

      if (request.file.size > MAX_IMAGE_BYTES) {
        throw new MediaError(
          413,
          'FILE_TOO_LARGE',
          'Maximum file size is 5 MB',
        );
      }

      response.set('Cache-Control', 'no-store');

      response.status(201).json(
        await media.avatar(
          user.id,
          request.file.mimetype,
          request.file.buffer,
        ),
      );
    },
  );

  router.get('/:id', async (request, response) => {
    const id = userIdSchema.safeParse(
      request.params.id,
    );

    if (!id.success) {
      throw new MediaError(
        400,
        'INVALID_MEDIA_ID',
        'Invalid media identifier',
      );
    }

    const user = getAuthenticatedUser(request);

    response.set('Cache-Control', 'no-store');

    response.status(200).json(
      await media.view(user.id, id.data),
    );
  });

  const mediaErrorHandler: ErrorRequestHandler = (
    error: unknown,
    _request,
    response,
    next,
  ): void => {
    if (response.headersSent) {
      next(error);
      return;
    }

    if (error instanceof MediaError) {
      response.status(error.status).json({
        success: false,

        error: {
          code: error.code,
          message: error.message,
        },
      });

      return;
    }

    if (error instanceof multer.MulterError) {
      response.status(
        error.code === 'LIMIT_FILE_SIZE' ? 413 : 400,
      ).json({
        success: false,

        error: {
          code: error.code,
          message: 'Invalid multipart upload',
        },
      });

      return;
    }

    next(error);
  };

  router.use(mediaErrorHandler);

  return router;
}
