import {
  Schema,
  model,
} from 'mongoose';

import type { InferSchemaType } from 'mongoose';

import {
  MAX_IMAGE_BYTES,
  imageTypes,
  userIdSchema,
} from '@s3t/shared';

const mediaSchema = new Schema(
  {
    _id: {
      type: String,
      required: true,
    },

    ownerId: {
      type: String,
      required: true,
      validate: (value: string) =>
        userIdSchema.safeParse(value).success,
    },

    objectKey: {
      type: String,
      required: true,
      unique: true,
    },

    contentType: {
      type: String,
      enum: [...imageTypes],
      required: true,
    },

    size: {
      type: Number,
      required: true,
      min: 12,
      max: MAX_IMAGE_BYTES,
    },

    etag: {
      type: String,
      required: true,
    },

    kind: {
      type: String,
      enum: ['image', 'avatar'],
      required: true,
    },

    createdAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
  },
  {
    collection: 'media_assets',
    strict: 'throw',
  },
);

mediaSchema.index({
  ownerId: 1,
  createdAt: -1,
});

export type StoredMedia = InferSchemaType<
  typeof mediaSchema
>;

export const MediaAsset = model(
  'MediaAsset',
  mediaSchema,
);
