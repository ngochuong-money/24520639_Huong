import {
  describe,
  expect,
  it,
} from "vitest";

import {
  mediaSignSchema,
  MAX_MEDIA_SIZE,
} from "../schemas/media.schema.js";

import {
  createObjectKey,
  isOwnedObject,
  matchesMediaMetadata,
} from "./storage.utils.js";

describe("Media signing schema", () => {
  it("accepts a valid image", () => {
    expect(
      mediaSignSchema.safeParse({
        mimeType: "image/png",
        size: 1024,
      }).success
    ).toBe(true);
  });

  it("rejects invalid MIME types", () => {
    expect(
      mediaSignSchema.safeParse({
        mimeType: "application/pdf",
        size: 1024,
      }).success
    ).toBe(false);
  });

  it("rejects oversized files", () => {
    expect(
      mediaSignSchema.safeParse({
        mimeType: "image/jpeg",
        size: MAX_MEDIA_SIZE + 1,
      }).success
    ).toBe(false);
  });

  it("rejects empty files", () => {
    expect(
      mediaSignSchema.safeParse({
        mimeType: "image/png",
        size: 0,
      }).success
    ).toBe(false);
  });

  it("rejects client-controlled object keys", () => {
    expect(
      mediaSignSchema.safeParse({
        mimeType: "image/png",
        size: 1024,
        objectKey: "another-user/image.png",
      }).success
    ).toBe(false);
  });
});

describe("Storage object ownership", () => {
  it("generates a unique object key", () => {
    const first = createObjectKey(
      "user-001",
      "image/png"
    );

    const second = createObjectKey(
      "user-001",
      "image/png"
    );

    expect(first).not.toBe(second);
    expect(first.endsWith(".png")).toBe(true);
  });

  it("recognizes the correct owner", () => {
    const key = createObjectKey(
      "user-001",
      "image/jpeg"
    );

    expect(
      isOwnedObject(key, "user-001")
    ).toBe(true);
  });

  it("rejects another user's object", () => {
    const key = createObjectKey(
      "user-001",
      "image/webp"
    );

    expect(
      isOwnedObject(key, "user-002")
    ).toBe(false);
  });
});

describe("Uploaded object verification", () => {
  it("accepts matching metadata", () => {
    expect(
      matchesMediaMetadata(
        {
          mimeType: "image/png",
          size: 1024,
        },
        {
          contentType: "image/png",
          contentLength: 1024,
        }
      )
    ).toBe(true);
  });

  it("rejects mismatched content types", () => {
    expect(
      matchesMediaMetadata(
        {
          mimeType: "image/png",
          size: 1024,
        },
        {
          contentType: "image/jpeg",
          contentLength: 1024,
        }
      )
    ).toBe(false);
  });

  it("rejects mismatched file sizes", () => {
    expect(
      matchesMediaMetadata(
        {
          mimeType: "image/png",
          size: 1024,
        },
        {
          contentType: "image/png",
          contentLength: 2048,
        }
      )
    ).toBe(false);
  });
});
