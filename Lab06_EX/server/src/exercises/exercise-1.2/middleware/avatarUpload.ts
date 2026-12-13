import multer from "multer";

import {
  MAX_MEDIA_SIZE,
  mediaMimeSchema,
} from "../../exercise-1.1/schemas/media.schema.js";

import {
  MediaStorageError,
} from "../../exercise-1.1/services/storage.service.js";

export const avatarUpload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: MAX_MEDIA_SIZE,
    files: 1,
    fields: 0,
    parts: 1,
    fieldNameSize: 100,
  },

  fileFilter: (_req, file, callback) => {
    const result =
      mediaMimeSchema.safeParse(
        file.mimetype
      );

    if (!result.success) {
      callback(
        new MediaStorageError(
          "Only JPEG, PNG and WebP are allowed.",
          400
        )
      );

      return;
    }

    callback(null, true);
  },
}).single("avatar");
