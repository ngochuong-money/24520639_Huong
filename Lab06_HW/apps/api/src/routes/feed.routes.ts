import { Router } from 'express';
import { executeIdempotent, IdempotencyConflictError } from '../services/idempotency.service.js';
import { postMutationSchema, publicStorySchema, setLikeSchema } from '@s3t/shared';

import type {
  ErrorRequestHandler,
  RequestHandler,
} from 'express';

import type Pusher from 'pusher';

import { z } from 'zod';

import { rateLimit } from 'express-rate-limit';

import {
  createPostSchema,
  createStorySchema,
  reactionSchema,
  postIdSchema,
  channelAuthSchema,
  privateFeedChannel,
  userIdSchema,
  FEED_CHANNEL,
  FEED_EVENT,
  FEED_RESYNC,
  storylineSchema,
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
  createPost,
  createStory,
  getFeedSnapshot,
  updateReaction,
  toViewerReaction,
} from '../services/feed.service.js';

import {
  Post,
  Story,
} from '../models/domain.models.js';

import { MediaAsset } from '../models/media.model.js';

import { MediaError } from '../services/media-security.js';

export function createFeedRouter(
  auth: AuthDependencies,
  media: MediaService,
  pusher?: Pusher,
) {
  const router = Router();

  const verify = authenticate(auth);

  const optionalAuth: RequestHandler = (
    request,
    response,
    next,
  ) => {
    return request.get('authorization')
      ? verify(request, response, next)
      : next();
  };

  const mutationLimit = rateLimit({
    windowMs: 60_000,
    limit: 100,
    standardHeaders: true,
    legacyHeaders: false,
  });

  router.get(
    '/posts',
    optionalAuth,

    async (request, response) => {
      const query = z.object({
        post: postIdSchema.optional(),
        storyline: storylineSchema.default('JUSTICE'),
      }).parse(request.query);

      response.set('Cache-Control', 'no-store');

      response.json(
        await getFeedSnapshot(
          request.authUser?.id,
          query.post,
          query.storyline,
        ),
      );
    },
  );

  router.post(
    '/posts',
    mutationLimit,
    verify,

    async (request, response) => {
      const input = createPostSchema.parse(
        request.body,
      );

      const user = getAuthenticatedUser(request);

      response.status(201).json(
        await executeIdempotent({ userId: user.id, clientRequestId: input.clientRequestId, operation: 'POST_CREATE', payload: input, schema: postMutationSchema, execute: session => createPost(user.id, input, session) }),
      );
    },
  );

  router.post(
    '/stories',
    mutationLimit,
    verify,

    async (request, response) => {
      const input = createStorySchema.parse(
        request.body,
      );

      const user = getAuthenticatedUser(request);

      response.status(201).json(
        await executeIdempotent({ userId: user.id, clientRequestId: input.clientRequestId, operation: 'STORY_CREATE', payload: input, schema: publicStorySchema, execute: session => createStory(user.id, input, session) }),
      );
    },
  );

  router.put('/posts/:id/like', mutationLimit, verify, async (request, response) => {
    const id = postIdSchema.parse(request.params.id);
    const input = setLikeSchema.parse(request.body);
    const user = getAuthenticatedUser(request);
    const result = await executeIdempotent({
      userId: user.id,
      clientRequestId: input.clientRequestId,
      operation: 'POST_LIKE',
      payload: { postId: id, ...input },
      schema: postMutationSchema,
      execute: session => updateReaction(user.id, id, { kind: 'like', active: input.liked }, session),
    });
    if (pusher) {
      await pusher.trigger(privateFeedChannel(user.id), FEED_EVENT, {
        type: 'viewer.upsert', viewer: result.viewer,
      }).catch(() => undefined);
    }
    response.json(result);
  });

  router.post(
    '/posts/:id/reactions',
    mutationLimit,
    verify,

    async (request, response) => {
      const id = postIdSchema.parse(
        request.params.id,
      );

      const input = reactionSchema.parse(
        request.body,
      );

      const user = getAuthenticatedUser(request);

      const result = await updateReaction(
        user.id,
        id,
        input,
      );

      if (pusher) {
        try {
          await pusher.trigger(
            privateFeedChannel(user.id),

            FEED_EVENT,

            {
              type: 'viewer.upsert',
              viewer: result.viewer,
            },
          );
        } catch {
          console.error(
            'Unable to synchronize viewer reaction',
          );

          void pusher.trigger(
            FEED_CHANNEL,
            FEED_RESYNC,
            {},
          ).catch(() => undefined);
        }
      }

      response.json(result);
    },
  );

  router.get(
    '/posts/media/:id',

    async (request, response) => {
      const id = userIdSchema.parse(
        request.params.id,
      );

      const asset = await MediaAsset.findOne({
        _id: id,
        kind: 'image',
      });

      if (!asset) {
        throw new MediaError(
          404,
          'MEDIA_NOT_FOUND',
          'Media not found',
        );
      }

      const [post, story] = await Promise.all([
        Post.exists({
          authorId: asset.ownerId,
          mediaIds: id,
        }),

        Story.exists({
          authorId: asset.ownerId,
          mediaId: id,
          expiresAt: { $gt: new Date() },
        }),
      ]);

      if (!post && !story) {
        throw new MediaError(
          404,
          'MEDIA_NOT_FOUND',
          'Published media not found',
        );
      }

      response.set('Cache-Control', 'no-store');

      response.json(
        await media.view(asset.ownerId, id),
      );
    },
  );

  router.post(
    '/realtime/auth',
    mutationLimit,
    verify,

    (request, response) => {
      if (!pusher) {
        throw new MediaError(
          503,
          'REALTIME_UNAVAILABLE',
          'Pusher has not been configured',
        );
      }

      const input = channelAuthSchema.parse(
        request.body,
      );

      const user = getAuthenticatedUser(request);

      if (
        input.channel_name !==
        privateFeedChannel(user.id)
      ) {
        throw new MediaError(
          403,
          'FORBIDDEN',
          'Invalid private channel',
        );
      }

      response.json(
        pusher.authorizeChannel(
          input.socket_id,
          input.channel_name,
        ),
      );
    },
  );

  router.get(
    '/posts/:id/reactions',
    verify,

    async (request, response) => {
      const id = postIdSchema.parse(
        request.params.id,
      );

      const user = getAuthenticatedUser(request);

      const post = await Post.findById(id);

      if (!post) {
        throw new MediaError(
          404,
          'POST_NOT_FOUND',
          'Post not found',
        );
      }

      response.set('Cache-Control', 'no-store');

      response.json(
        toViewerReaction(post, user.id),
      );
    },
  );

  const handleFeedError: ErrorRequestHandler = (
    error: unknown,
    _request,
    response,
    next,
  ): void => {
    if (response.headersSent) {
      next(error);
      return;
    }

    if (error instanceof IdempotencyConflictError) {
      response.status(409).json({ success: false, error: { code: 'IDEMPOTENCY_CONFLICT', message: error.message } });
      return;
    }

    if (error instanceof z.ZodError) {
      response.status(400).json({
        success: false,

        error: {
          code: 'INVALID_INPUT',
          message: 'Invalid feed request',
        },
      });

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

    next(error);
  };

  router.use(handleFeedError);

  return router;
}
