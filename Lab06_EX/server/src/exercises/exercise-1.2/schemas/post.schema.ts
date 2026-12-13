import { z } from "zod";

export const createPostSchema = z
  .object({
    caption: z
      .string()
      .trim()
      .min(1, "Caption is required.")
      .max(2000),

    uploadId: z.uuid().optional(),

    clientRequestId: z.uuid().optional(),
  })
  .strict();

export type CreatePostInput =
  z.infer<typeof createPostSchema>;
