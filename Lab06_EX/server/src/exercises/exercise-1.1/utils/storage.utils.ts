import {
  createHash,
  randomUUID,
} from "node:crypto";

import {
  MAX_MEDIA_SIZE,
} from "../schemas/media.schema.js";

import type {
  MediaMimeType,
  MediaSignInput,
} from "../schemas/media.schema.js";

const extensions: Record<
  MediaMimeType,
  string
> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

function ownerPrefix(uid: string): string {
  const ownerHash = createHash("sha256")
    .update(uid)
    .digest("hex");

  return `evidence/${ownerHash}/`;
}

export function createObjectKey(
  uid: string,
  mimeType: MediaMimeType
): string {
  return (
    ownerPrefix(uid) +
    randomUUID() +
    "." +
    extensions[mimeType]
  );
}

export function isOwnedObject(
  objectKey: string,
  uid: string
): boolean {
  return objectKey.startsWith(
    ownerPrefix(uid)
  );
}

interface UploadedMetadata {
  contentType?: string | undefined;
  contentLength?: number | undefined;
}

export function matchesMediaMetadata(
  expected: MediaSignInput,
  actual: UploadedMetadata
): boolean {
  return (
    actual.contentType === expected.mimeType &&
    actual.contentLength === expected.size &&
    expected.size > 0 &&
    expected.size <= MAX_MEDIA_SIZE
  );
}

export function createPublicMediaUrl(
  baseUrl: string,
  objectKey: string
): string {
  const encodedKey = objectKey
    .split("/")
    .map(encodeURIComponent)
    .join("/");

  return (
    baseUrl.replace(/\/+$/, "") +
    "/" +
    encodedKey
  );
}
