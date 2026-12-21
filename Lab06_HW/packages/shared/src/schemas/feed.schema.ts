import { z } from 'zod';
import { clientRequestIdSchema } from './idempotency.schema.js';

export const FEED_CHANNEL = 's3t-evidence-feed';
export const FEED_EVENT = 'feed-delta';
export const FEED_RESYNC = 'feed-resync';

export function privateFeedChannel(userId: string) {
  return `private-user-${userId}`;
}

export const postIdSchema = z
  .string()
  .regex(/^[a-f0-9]{24}$/);

export const createPostSchema = z.strictObject({
  clientRequestId: clientRequestIdSchema,
  text: z.string().trim().max(1000),

  mediaIds: z.array(z.uuid()).max(4),
}).refine(
  (data) =>
    data.text.length > 0 ||
    data.mediaIds.length > 0,

  'A post requires text or media',
).refine(
  (data) =>
    new Set(data.mediaIds).size === data.mediaIds.length,

  'Duplicate media references',
);

export const storylineSchema = z.enum([
  'JUSTICE',
  'FOOTBALL',
]);

export type Storyline = z.infer<typeof storylineSchema>;

export const createStorySchema = z.strictObject({
  clientRequestId: clientRequestIdSchema,
  caption: z.string().trim().max(200),
  mediaId: z.uuid(),
  storyline: storylineSchema.default('JUSTICE'),
  matchId: z.uuid().optional(),
});

export const reactionSchema = z.strictObject({
  kind: z.enum(['like', 'verify']),
  active: z.boolean(),
});

export const publicPostSchema = z.object({
  clientRequestId: clientRequestIdSchema.optional(),
  id: postIdSchema,
  author: z.string(),
  text: z.string(),
  mediaIds: z.array(z.uuid()),
  likeCount: z.number().int().nonnegative(),
  verifyCount: z.number().int().nonnegative(),
  revision: z.number().int().nonnegative(),
  createdAt: z.iso.datetime(),
});

export const publicStorySchema = z.object({
  clientRequestId: clientRequestIdSchema.optional(),
  id: postIdSchema,
  author: z.string(),
  caption: z.string(),
  mediaId: z.uuid(),
  storyline: storylineSchema.default('JUSTICE'),
  matchId: z.uuid().optional(),
  revision: z.number().int().nonnegative(),
  createdAt: z.iso.datetime(),
  expiresAt: z.iso.datetime(),
});

export const viewerReactionSchema = z.object({
  postId: postIdSchema,
  revision: z.number().int().nonnegative(),
  liked: z.boolean(),
  verified: z.boolean(),
});

export const postMutationSchema = z.object({
  post: publicPostSchema,
  viewer: viewerReactionSchema,
});

export const feedSnapshotSchema = z.object({
  posts: z.array(publicPostSchema),
  stories: z.array(publicStorySchema),
  viewer: z.array(viewerReactionSchema),
});

export const feedDeltaSchema = z.discriminatedUnion(
  'type',
  [
    z.object({
      type: z.literal('post.upsert'),
      post: publicPostSchema,
    }),

    z.object({
      type: z.literal('post.remove'),
      id: postIdSchema,
    }),

    z.object({
      type: z.literal('story.upsert'),
      story: publicStorySchema,
    }),

    z.object({
      type: z.literal('story.remove'),
      id: postIdSchema,
    }),

    z.object({
      type: z.literal('viewer.upsert'),
      viewer: viewerReactionSchema,
    }),
  ],
);

export const channelAuthSchema = z.strictObject({
  socket_id: z.string().regex(/^\d+\.\d+$/),
  channel_name: z.string().max(100),
});

export const channelAuthResponseSchema = z.object({
  auth: z.string(),
});

export type PublicPost = z.infer<typeof publicPostSchema>;

export type PublicStory = z.infer<typeof publicStorySchema>;

export type ViewerReaction = z.infer<
  typeof viewerReactionSchema
>;

export type FeedDelta = z.infer<typeof feedDeltaSchema>;

export type FeedSnapshot = z.infer<typeof feedSnapshotSchema>;

export type CreatePostInput = z.infer<typeof createPostSchema>;

export type CreateStoryInput = z.input<typeof createStorySchema>;

export type ReactionInput = z.infer<typeof reactionSchema>;
