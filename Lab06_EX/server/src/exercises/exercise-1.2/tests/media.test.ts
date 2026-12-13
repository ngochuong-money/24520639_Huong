import {
  describe,
  expect,
  it,
} from "vitest";

import {
  createPostSchema,
} from "../schemas/post.schema.js";

import {
  mediaSignSchema,
  SIGNED_URL_EXPIRATION,
} from "../../exercise-1.1/schemas/media.schema.js";

import {
  validateImageContent,
} from "../utils/imageValidation.js";

describe("Post schema", () => {
  it("accepts a valid caption", () => {
    expect(
      createPostSchema.safeParse({
        caption: "Evidence report",
      }).success
    ).toBe(true);
  });

  it("rejects empty captions", () => {
    expect(
      createPostSchema.safeParse({
        caption: " ",
      }).success
    ).toBe(false);
  });

  it("rejects forged author identities", () => {
    expect(
      createPostSchema.safeParse({
        caption: "Evidence",
        authorUid: "another-user",
      }).success
    ).toBe(false);
  });

  it("rejects arbitrary media URLs", () => {
    expect(
      createPostSchema.safeParse({
        caption: "Evidence",
        mediaUrl: "https://example.com/a.png",
      }).success
    ).toBe(false);
  });

  it("rejects client-controlled verification", () => {
    expect(
      createPostSchema.safeParse({
        caption: "Evidence",
        verified: true,
      }).success
    ).toBe(false);
  });
});

describe("Media security", () => {
  it("rejects unsupported MIME types", () => {
    expect(
      mediaSignSchema.safeParse({
        mimeType: "application/pdf",
        size: 1024,
      }).success
    ).toBe(false);
  });

  it("rejects oversized media", () => {
    expect(
      mediaSignSchema.safeParse({
        mimeType: "image/png",
        size: 5 * 1024 * 1024 + 1,
      }).success
    ).toBe(false);
  });

  it("limits signed URLs to 300 seconds", () => {
    expect(
      SIGNED_URL_EXPIRATION
    ).toBeLessThanOrEqual(300);
  });

  it("rejects text disguised as an image", async () => {
    await expect(
      validateImageContent(
        Buffer.from("This is not an image"),
        "image/png"
      )
    ).rejects.toThrow();
  });

  it("rejects a mismatched MIME type", async () => {
    const png = Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jR1sAAAAASUVORK5CYII=",
      "base64"
    );

    await expect(
      validateImageContent(
        png,
        "image/jpeg"
      )
    ).rejects.toThrow();
  });

  it("accepts matching PNG content", async () => {
    const png = Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jR1sAAAAASUVORK5CYII=",
      "base64"
    );

    await expect(
      validateImageContent(
        png,
        "image/png"
      )
    ).resolves.toBe("image/png");
  });
});
