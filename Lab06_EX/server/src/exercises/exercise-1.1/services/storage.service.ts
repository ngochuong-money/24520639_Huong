import { randomUUID } from "node:crypto";

import {
  GetObjectCommand,
  PutObjectCommand,
  HeadObjectCommand,
  CopyObjectCommand,
} from "@aws-sdk/client-s3";

import {
  getSignedUrl,
} from "@aws-sdk/s3-request-presigner";

import {
  getR2Client,
  getR2Config,
} from "../config/r2.config.js";

import {
  mediaSignSchema,
  mediaCompleteSchema,
  SIGNED_URL_EXPIRATION,
} from "../schemas/media.schema.js";

import {
  createObjectKey,
  createPublicMediaUrl,
  isOwnedObject,
  matchesMediaMetadata,
} from "../utils/storage.utils.js";

import {
  MediaUpload,
} from "../models/MediaUpload.js";

import { MediaStorageError } from "../utils/storage.error.js";
export { MediaStorageError } from "../utils/storage.error.js";
import { validateImageContent } from "../../exercise-1.2/utils/imageValidation.js";

function requireUid(uid: string) {
  if (!uid.trim()) {
    throw new MediaStorageError(
      "Authentication required.",
      401
    );
  }
}

export async function createSignedUpload(
  uid: string,
  input: unknown
) {
  requireUid(uid);

  const metadata =
    mediaSignSchema.parse(input);

  const config = getR2Config();
  const client = getR2Client();

  const uploadId = randomUUID();

  const objectKey = createObjectKey(
    uid,
    metadata.mimeType
  );

  const expiresAt = new Date(
    Date.now() +
      SIGNED_URL_EXPIRATION * 1000
  );

  const command = new PutObjectCommand({
    Bucket: config.R2_BUCKET_NAME,
    Key: `pending/${objectKey}`,
    ContentType: metadata.mimeType,
    ContentLength: metadata.size,
  });

  const uploadUrl = await getSignedUrl(
    client,
    command,
    {
      expiresIn: SIGNED_URL_EXPIRATION,

      signableHeaders: new Set([
        "content-type",
        "content-length",
      ]),
    }
  );

  await MediaUpload.create({
    uploadId,
    authorUid: uid,
    objectKey,
    mimeType: metadata.mimeType,
    size: metadata.size,
    status: "pending",
    expiresAt,
  });

  return {
    uploadId,
    uploadUrl,
    method: "PUT" as const,
    headers: {
      "Content-Type": metadata.mimeType,
    },
    expiresAt: expiresAt.toISOString(),
  };
}

export async function completeMediaUpload(
  uid: string,
  input: unknown
) {
  requireUid(uid);

  const { uploadId } =
    mediaCompleteSchema.parse(input);

  const upload = await MediaUpload.findOne({
    uploadId,
    authorUid: uid,
  });

  if (!upload) {
    throw new MediaStorageError(
      "Upload not found.",
      404
    );
  }

  if (!isOwnedObject(upload.objectKey, uid)) {
    throw new MediaStorageError(
      "Object ownership mismatch.",
      403
    );
  }

  const config = getR2Config();
  const client = getR2Client();

  const mediaUrl = createPublicMediaUrl(
    config.R2_PUBLIC_BASE_URL,
    upload.objectKey
  );

  if (upload.status === "completed") {
    return {
      uploadId,
      mediaUrl,
      mimeType: upload.mimeType,
      size: upload.size,
    };
  }

  if (upload.expiresAt.getTime() <= Date.now()) {
    throw new MediaStorageError(
      "Upload session expired.",
      410
    );
  }

  const pendingKey =
    `pending/${upload.objectKey}`;

  const uploadedObject = await client.send(
    new HeadObjectCommand({
      Bucket: config.R2_BUCKET_NAME,
      Key: pendingKey,
    })
  );

  const valid = matchesMediaMetadata(
    {
      mimeType: upload.mimeType,
      size: upload.size,
    },
    {
      contentType:
        uploadedObject.ContentType,

      contentLength:
        uploadedObject.ContentLength,
    }
  );

  if (!valid || !uploadedObject.ETag) {
    throw new MediaStorageError(
      "Uploaded object metadata mismatch.",
      400
    );
  }

  const pendingObject = await client.send(new GetObjectCommand({
    Bucket: config.R2_BUCKET_NAME,
    Key: pendingKey,
    IfMatch: uploadedObject.ETag,
  }));
  if (!pendingObject.Body) {
    throw new MediaStorageError("Uploaded object is empty.", 400);
  }
  const chunks: Buffer[] = [];
  let totalBytes = 0;
  for await (const chunk of pendingObject.Body.transformToWebStream()) {
    totalBytes += chunk.byteLength;
    if (totalBytes > upload.size) {
      throw new MediaStorageError("Uploaded object exceeds declared size.", 400);
    }
    chunks.push(Buffer.from(chunk));
  }
  if (totalBytes !== upload.size) {
    throw new MediaStorageError("Uploaded object size mismatch.", 400);
  }
  await validateImageContent(Buffer.concat(chunks), upload.mimeType);

  const copySource = [
    config.R2_BUCKET_NAME,
    ...pendingKey.split("/"),
  ]
    .map(encodeURIComponent)
    .join("/");

  await client.send(
    new CopyObjectCommand({
      Bucket: config.R2_BUCKET_NAME,
      Key: upload.objectKey,
      CopySource: copySource,
      CopySourceIfMatch: uploadedObject.ETag,
    })
  );

  const finalObject = await client.send(
    new HeadObjectCommand({
      Bucket: config.R2_BUCKET_NAME,
      Key: upload.objectKey,
    })
  );

  if (
    !finalObject.ETag ||
    finalObject.ETag !== uploadedObject.ETag ||
    !matchesMediaMetadata(
      {
        mimeType: upload.mimeType,
        size: upload.size,
      },
      {
        contentType: finalObject.ContentType,
        contentLength: finalObject.ContentLength,
      }
    )
  ) {
    throw new MediaStorageError(
      "Final object verification failed.",
      400
    );
  }

  await MediaUpload.updateOne(
    {
      uploadId,
      authorUid: uid,
      status: "pending",
    },
    {
      $set: {
        status: "completed",
        completedAt: new Date(),
        etag: finalObject.ETag,
      },
    }
  );

  return {
    uploadId,
    mediaUrl,
    mimeType: upload.mimeType,
    size: upload.size,
  };
}
