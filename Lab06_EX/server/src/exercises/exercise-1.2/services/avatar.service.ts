import {
  PutObjectCommand,
} from "@aws-sdk/client-s3";

import {
  getR2Client,
  getR2Config,
} from "../../exercise-1.1/config/r2.config.js";

import {
  createObjectKey,
  createPublicMediaUrl,
} from "../../exercise-1.1/utils/storage.utils.js";

import {
  validateImageContent,
} from "../utils/imageValidation.js";

export async function uploadAvatar(
  uid: string,
  file: Express.Multer.File
) {
  const mimeType =
    await validateImageContent(
      file.buffer,
      file.mimetype
    );

  const objectKey =
    `avatars/${createObjectKey(uid, mimeType)}`;

  const config = getR2Config();
  const client = getR2Client();

  await client.send(
    new PutObjectCommand({
      Bucket: config.R2_BUCKET_NAME,
      Key: objectKey,
      Body: file.buffer,
      ContentType: mimeType,
      ContentLength: file.size,
    })
  );

  return {
    avatarUrl: createPublicMediaUrl(
      config.R2_PUBLIC_BASE_URL,
      objectKey
    ),
  };
}
