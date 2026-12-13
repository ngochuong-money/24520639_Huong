import {
  fileTypeFromBuffer,
} from "file-type";

import {
  mediaMimeSchema,
  MAX_MEDIA_SIZE,
} from "../../exercise-1.1/schemas/media.schema.js";

import {
  MediaStorageError,
} from "../../exercise-1.1/utils/storage.error.js";

export async function validateImageContent(
  buffer: Uint8Array,
  declaredMimeType: string
) {
  if (
    buffer.byteLength === 0 ||
    buffer.byteLength > MAX_MEDIA_SIZE
  ) {
    throw new MediaStorageError(
      "Invalid image size.",
      400
    );
  }

  const declared =
    mediaMimeSchema.safeParse(
      declaredMimeType
    );

  if (!declared.success) {
    throw new MediaStorageError(
      "Unsupported image MIME type.",
      400
    );
  }

  const detected =
    await fileTypeFromBuffer(buffer)
      .catch(() => undefined);

  if (
    !detected ||
    detected.mime !== declared.data
  ) {
    throw new MediaStorageError(
      "Invalid image binary content.",
      400
    );
  }

  return declared.data;
}
