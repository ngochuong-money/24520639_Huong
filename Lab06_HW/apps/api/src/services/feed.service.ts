import { z } from 'zod';
import type { ClientSession } from 'mongoose';

import {
  publicPostSchema,
  publicStorySchema,
  postIdSchema,
  viewerReactionSchema,
} from '@s3t/shared';

import {
  Post,
  Story,
} from '../models/domain.models.js';

import { MediaAsset } from '../models/media.model.js';

import { FootballMatch } from '../models/football.models.js';

import { MediaError } from './media-security.js';

import type {
  CreatePostInput,
  CreateStoryInput,
  ReactionInput,
  Storyline,
} from '@s3t/shared';

const rawPostSchema = z.object({
  _id: z.unknown(),
  clientRequestId: z.uuid().optional(),
  authorId: z.uuid(),
  text: z.string().default(''),
  mediaIds: z.array(z.uuid()).default([]),
  likedBy: z.array(z.uuid()).default([]),
  verifiedBy: z.array(z.uuid()).default([]),
  revision: z.number().int().default(1),
  createdAt: z.date(),
});

const rawStorySchema = z.object({
  _id: z.unknown(),
  clientRequestId: z.uuid().optional(),
  authorId: z.uuid(),
  caption: z.string().default(''),
  mediaId: z.uuid(),
  storyline: z.enum(['JUSTICE', 'FOOTBALL']).default('JUSTICE'),
  matchId: z.uuid().optional(),
  revision: z.number().int().default(1),
  createdAt: z.date(),
  expiresAt: z.date(),
});

export function toPublicPost(document: unknown) {
  const post = rawPostSchema.parse(document);

  return publicPostSchema.parse({
    id: postIdSchema.parse(String(post._id)),

    author: 'Community member',

    text: post.text,
    ...(post.clientRequestId ? { clientRequestId: post.clientRequestId } : {}),
    mediaIds: post.mediaIds,
    likeCount: post.likedBy.length,
    verifyCount: post.verifiedBy.length,
    revision: post.revision,
    createdAt: post.createdAt.toISOString(),
  });
}

export function toPublicStory(document: unknown) {
  const story = rawStorySchema.parse(document);

  return publicStorySchema.parse({
    id: postIdSchema.parse(String(story._id)),

    author: 'Community member',

    caption: story.caption,
    ...(story.clientRequestId ? { clientRequestId: story.clientRequestId } : {}),
    mediaId: story.mediaId,
    storyline: story.storyline,
    ...(story.matchId ? { matchId: story.matchId } : {}),
    revision: story.revision,
    createdAt: story.createdAt.toISOString(),
    expiresAt: story.expiresAt.toISOString(),
  });
}

export function toViewerReaction(
  document: unknown,
  ownerId: string,
) {
  const post = rawPostSchema.parse(document);

  return viewerReactionSchema.parse({
    postId: String(post._id),
    revision: post.revision,

    liked: post.likedBy.includes(ownerId),

    verified: post.verifiedBy.includes(ownerId),
  });
}

async function verifyOwnedMedia(
  ownerId: string,
  mediaIds: string[],
  session?: ClientSession,
): Promise<void> {
  if (mediaIds.length === 0) {
    return;
  }

  const count = await MediaAsset.countDocuments({
    _id: { $in: mediaIds },
    ownerId,
    kind: 'image',
  }).session(session ?? null);

  if (count !== mediaIds.length) {
    throw new MediaError(
      403,
      'INVALID_MEDIA_OWNERSHIP',
      'Media must be verified and owned by the current user',
    );
  }
}

export async function createPost(
  ownerId: string,
  input: CreatePostInput,
  session?: ClientSession,
) {
  await verifyOwnedMedia(
    ownerId,
    input.mediaIds,
    session,
  );

  const [post] = await Post.create([{
    authorId: ownerId,
    text: input.text,
    mediaIds: input.mediaIds,
    clientRequestId: input.clientRequestId,
  }], session ? { session } : {});
  if (!post) throw new Error('Post creation failed');

  return {
    post: toPublicPost(post),
    viewer: toViewerReaction(post, ownerId),
  };
}

export async function createStory(
  ownerId: string,
  input: Omit<CreateStoryInput, 'clientRequestId'> & { clientRequestId?: string },
  session?: ClientSession,
) {
  await verifyOwnedMedia(
    ownerId,
    [input.mediaId],
    session,
  );

  const storyline = input.storyline ?? 'JUSTICE';

  if (storyline === 'FOOTBALL') {
    const match = input.matchId
      ? await FootballMatch.exists({
          _id: input.matchId,
          status: 'FINISHED',
        }).session(session ?? null)
      : null;

    if (!match) {
      throw new MediaError(
        400,
        'INVALID_MATCH',
        'A completed match is required',
      );
    }
  } else if (input.matchId) {
    throw new MediaError(
      400,
      'INVALID_STORYLINE',
      'Match references require football storyline',
    );
  }

  const [story] = await Story.create([{
    authorId: ownerId,
    caption: input.caption,
    mediaId: input.mediaId,
    ...(input.clientRequestId ? { clientRequestId: input.clientRequestId } : {}),
    storyline,
    ...(input.matchId ? { matchId: input.matchId } : {}),

    expiresAt: new Date(
      Date.now() + 24 * 60 * 60 * 1000,
    ),
  }], session ? { session } : {});
  if (!story) throw new Error('Story creation failed');

  return toPublicStory(story);
}

export async function getFeedSnapshot(
  ownerId?: string,
  focusId?: string,
  storyline: Storyline = 'JUSTICE',
) {
  const [posts, stories] = await Promise.all([
    Post.find()
      .sort({ createdAt: -1, _id: -1 })
      .limit(50)
      .lean(),

    Story.find({
      mediaId: { $exists: true },
      expiresAt: { $gt: new Date() },
      // Legacy stories predate the storyline field and belong to Justice.
      ...(storyline === 'JUSTICE'
        ? { storyline: { $in: ['JUSTICE', null] } }
        : { storyline }),
    })
      .sort({ createdAt: -1 })
      .limit(30)
      .lean(),
  ]);

  if (
    focusId &&
    !posts.some((post) =>
      String(post._id) === focusId,
    )
  ) {
    const target = await Post.findById(focusId)
      .lean();

    if (target) {
      posts.push(target);
    }
  }

  return {
    posts: posts.map(toPublicPost),

    stories: stories.map(toPublicStory),

    viewer: ownerId
      ? posts.map((post) =>
          toViewerReaction(post, ownerId),
        )
      : [],
  };
}

export async function updateReaction(
  ownerId: string,
  postId: string,
  input: ReactionInput,
  session?: ClientSession,
) {
  const field =
    input.kind === 'like'
      ? 'likedBy'
      : 'verifiedBy';

  const filter = {
    _id: postId,

    [field]: input.active
      ? { $ne: ownerId }
      : ownerId,
  };

  const update = input.active
    ? {
        $addToSet: {
          [field]: ownerId,
        },

        $inc: {
          revision: 1,
        },
      }
    : {
        $pull: {
          [field]: ownerId,
        },

        $inc: {
          revision: 1,
        },
      };

  const changed = await Post.findOneAndUpdate(
    filter,
    update,
    {
      new: true,
      ...(session ? { session } : {}),
    },
  );

  const post =
    changed ?? await Post.findById(postId).session(session ?? null);

  if (!post) {
    throw new MediaError(
      404,
      'POST_NOT_FOUND',
      'Post not found',
    );
  }

  return {
    post: toPublicPost(post),

    viewer: toViewerReaction(
      post,
      ownerId,
    ),
  };
}
