import {
  Schema,
  model,
} from "mongoose";

import type {
  MediaMimeType,
} from "../schemas/media.schema.js";

interface IMediaUpload {
  uploadId: string;
  authorUid: string;
  objectKey: string;
  mimeType: MediaMimeType;
  size: number;
  status: "pending" | "completed";
  expiresAt: Date;
  completedAt?: Date;
  etag?: string;
}

const mediaUploadSchema =
  new Schema<IMediaUpload>(
    {
      uploadId: {
        type: String,
        required: true,
        unique: true,
      },

      authorUid: {
        type: String,
        required: true,
        index: true,
      },

      objectKey: {
        type: String,
        required: true,
        unique: true,
      },

      mimeType: {
        type: String,
        required: true,
        enum: [
          "image/jpeg",
          "image/png",
          "image/webp",
        ],
      },

      size: {
        type: Number,
        required: true,
        min: 1,
        max: 5 * 1024 * 1024,
      },

      status: {
        type: String,
        enum: ["pending", "completed"],
        default: "pending",
      },

      expiresAt: {
        type: Date,
        required: true,
      },

      completedAt: {
        type: Date,
      },

      etag: {
        type: String,
      },
    },
    {
      timestamps: true,
      strict: "throw",
    }
  );

mediaUploadSchema.index({
  authorUid: 1,
  status: 1,
});

export const MediaUpload = model<IMediaUpload>(
  "MediaUpload",
  mediaUploadSchema
);
