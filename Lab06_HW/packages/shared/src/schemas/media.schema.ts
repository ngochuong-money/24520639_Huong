import { z } from 'zod';

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const UPLOAD_TTL = 300;

export const imageTypes = [
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;

export const imageTypeSchema = z.enum(imageTypes);

export type ImageType = z.infer<typeof imageTypeSchema>;

export const signMediaSchema = z.strictObject({
  contentType: imageTypeSchema,
  size: z.number().int().min(12).max(MAX_IMAGE_BYTES),
});

export type SignMediaInput = z.infer<
  typeof signMediaSchema
>;

export const signedUploadSchema = z.object({
  uploadUrl: z.url(),
  uploadFields: z.record(z.string(), z.string()),
  ticket: z.string(),
  expiresAt: z.number(),
  finalizeExpiresAt: z.number(),
});

export type SignedUpload = z.infer<
  typeof signedUploadSchema
>;

export const completeMediaSchema = z.strictObject({
  ticket: z.string().min(1).max(2048),
});

export const mediaAssetSchema = z.object({
  id: z.uuid(),
  contentType: imageTypeSchema,
  size: z.number().int().max(MAX_IMAGE_BYTES),
  kind: z.enum(['image', 'avatar']),
  createdAt: z.iso.datetime(),
});

export const mediaResultSchema = z.object({
  asset: mediaAssetSchema,
  viewUrl: z.url(),
});

export type MediaResult = z.infer<
  typeof mediaResultSchema
>;
