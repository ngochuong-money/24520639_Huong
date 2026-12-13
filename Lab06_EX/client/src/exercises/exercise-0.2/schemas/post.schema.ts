import { z } from "zod";

export const postSchema = z.object({
  _id: z.string().min(1),
  authorUid: z.string().min(1),
  authorName: z.string().min(1),
  caption: z.string().max(2000),
  mediaUrl: z.url().nullable(),
  createdAt: z.iso.datetime(),
  verified: z.boolean().default(false),
});

export const postListSchema = z.array(postSchema);

export const postDraftSchema = z.object({
  caption: z
    .string()
    .trim()
    .min(1, "Caption is required.")
    .max(2000, "Caption is too long."),
});
