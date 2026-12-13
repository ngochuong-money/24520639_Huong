import { describe, expect, it } from "vitest";

import {
  validateEvidenceImage,
  MAX_IMAGE_SIZE,
  canVerifyEvidence,
} from "./evidence.utils";

describe("Evidence image validation", () => {
  it("accepts JPEG images", () => {
    expect(
      validateEvidenceImage({
        type: "image/jpeg",
        size: 1024,
      })
    ).toBeNull();
  });

  it("accepts PNG images", () => {
    expect(
      validateEvidenceImage({
        type: "image/png",
        size: 1024,
      })
    ).toBeNull();
  });

  it("accepts WebP images", () => {
    expect(
      validateEvidenceImage({
        type: "image/webp",
        size: 1024,
      })
    ).toBeNull();
  });

  it("rejects unsupported MIME types", () => {
    expect(
      validateEvidenceImage({
        type: "application/pdf",
        size: 1024,
      })
    ).not.toBeNull();
  });

  it("rejects oversized images", () => {
    expect(
      validateEvidenceImage({
        type: "image/png",
        size: MAX_IMAGE_SIZE + 1,
      })
    ).not.toBeNull();
  });

  it("accepts the maximum allowed size", () => {
    expect(
      validateEvidenceImage({
        type: "image/png",
        size: MAX_IMAGE_SIZE,
      })
    ).toBeNull();
  });

  it("rejects empty files", () => {
    expect(
      validateEvidenceImage({
        type: "image/png",
        size: 0,
      })
    ).not.toBeNull();
  });
});

describe("Evidence verification authorization", () => {
  it("rejects unauthenticated users", () => {
    expect(
      canVerifyEvidence(null)
    ).toBe(false);
  });

  it("rejects regular members", () => {
    expect(
      canVerifyEvidence("member")
    ).toBe(false);
  });

  it("allows moderators", () => {
    expect(
      canVerifyEvidence("moderator")
    ).toBe(true);
  });

  it("allows administrators", () => {
    expect(
      canVerifyEvidence("admin")
    ).toBe(true);
  });
});
