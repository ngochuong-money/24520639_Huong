import { describe, expect, it } from "vitest";

import { isUploadBusy } from "../types/upload.types";

import {
  validateSignedUpload,
  calculateUploadProgress,
} from "../services/uploadPipeline.service";

describe("Upload lifecycle", () => {
  it.each(["signing", "uploading", "verifying", "publishing"] as const)(
    "recognizes %s as busy",
    (phase) => {
      expect(isUploadBusy(phase)).toBe(true);
    }
  );

  it.each(["idle", "completed", "cancelled", "error"] as const)(
    "recognizes %s as inactive",
    (phase) => {
      expect(isUploadBusy(phase)).toBe(false);
    }
  );
});

describe("Upload progress", () => {
  it("calculates percentage", () => {
    expect(calculateUploadProgress(50, 100)).toBe(50);
  });

  it("handles unknown total size", () => {
    expect(calculateUploadProgress(50, 0)).toBe(0);
  });

  it("never exceeds 100 percent", () => {
    expect(calculateUploadProgress(120, 100)).toBe(100);
  });
});

describe("Signed upload validation", () => {
  const signed = {
    uploadId: "550e8400-e29b-41d4-a716-446655440000",
    uploadUrl: "https://example.r2.cloudflarestorage.com/bucket/file.png",
    method: "PUT",
    headers: { "Content-Type": "image/png" },
    expiresAt: new Date(Date.now() + 300_000).toISOString(),
  };

  it("accepts valid R2 signing data", () => {
    expect(() => validateSignedUpload(signed)).not.toThrow();
  });

  it("rejects expired signed URLs", () => {
    expect(() =>
      validateSignedUpload({
        ...signed,
        expiresAt: new Date(Date.now() - 1000).toISOString(),
      })
    ).toThrow();
  });

  it("rejects untrusted upload hosts", () => {
    expect(() =>
      validateSignedUpload({ ...signed, uploadUrl: "https://example.com/upload" })
    ).toThrow();
  });

  it("rejects insecure HTTP URLs", () => {
    expect(() =>
      validateSignedUpload({
        ...signed,
        uploadUrl: "http://example.r2.cloudflarestorage.com/file",
      })
    ).toThrow();
  });

  it("rejects unsupported MIME types", () => {
    expect(() =>
      validateSignedUpload({
        ...signed,
        headers: { "Content-Type": "application/pdf" },
      })
    ).toThrow();
  });
});
