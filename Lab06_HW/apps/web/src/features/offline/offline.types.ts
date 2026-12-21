import { z } from "zod";

import {
  createPostSchema,
  createStorySchema,
  setLikeSchema,
  postIdSchema,
  clientRequestIdSchema,
  syncStatusSchema,
  signMediaSchema,
} from "@s3t/shared";

const attachmentSchema = z.object({
  id: z.uuid(),
  file: z.instanceof(File).refine(file => signMediaSchema.safeParse({ contentType: file.type, size: file.size }).success),
});

const base = z.object({
  clientRequestId: clientRequestIdSchema,
  ownerId: z.string().min(1),
  createdAt: z.number().nonnegative(),
  attempts: z.number().int().nonnegative(),
  status: syncStatusSchema,
  error: z.string().optional(),
});

export const queueItemSchema =
  z.discriminatedUnion("kind", [
    base.extend({
      kind: z.literal("POST_CREATE"),
      payload: createPostSchema,
      attachments: z.array(attachmentSchema).max(4).optional(),
    }),

    base.extend({
      kind: z.literal("STORY_CREATE"),
      payload: createStorySchema,
      attachments: z.array(attachmentSchema).max(1).optional(),
    }),

    base.extend({
      kind: z.literal("POST_LIKE"),
      postId: postIdSchema,
      payload: setLikeSchema,
    }),
  ]);

export type QueueItem = z.infer<
  typeof queueItemSchema
>;
