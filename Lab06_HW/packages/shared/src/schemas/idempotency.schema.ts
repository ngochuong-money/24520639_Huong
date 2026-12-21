import { z } from "zod";

export const clientRequestIdSchema = z.uuid();

export const mutationKindSchema = z.enum([
  "POST_CREATE",
  "STORY_CREATE",
  "POST_LIKE",
]);

export const syncStatusSchema = z.enum([
  "PENDING",
  "SYNCING",
  "FAILED",
]);

export type MutationKind = z.infer<
  typeof mutationKindSchema
>;

export type SyncStatus = z.infer<
  typeof syncStatusSchema
>;

export const setLikeSchema = z.strictObject({
  clientRequestId: clientRequestIdSchema,
  liked: z.boolean(),
});
