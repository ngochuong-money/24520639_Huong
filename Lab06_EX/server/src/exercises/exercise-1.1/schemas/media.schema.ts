import { z } from "zod";

export const MAX_MEDIA_SIZE =
  5 * 1024 * 1024;

export const SIGNED_URL_EXPIRATION = 300;

export const mediaMimeSchema = z.enum([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export const mediaSignSchema = z
  .object({
    mimeType: mediaMimeSchema,

    size: z
      .number()
      .int()
      .positive()
      .max(MAX_MEDIA_SIZE),
  })
  .strict();

export const mediaCompleteSchema = z
  .object({
    uploadId: z.uuid(),
  })
  .strict();

export type MediaMimeType =
  z.infer<typeof mediaMimeSchema>;

export type MediaSignInput =
  z.infer<typeof mediaSignSchema>;

export type MediaCompleteInput =
  z.infer<typeof mediaCompleteSchema>;
