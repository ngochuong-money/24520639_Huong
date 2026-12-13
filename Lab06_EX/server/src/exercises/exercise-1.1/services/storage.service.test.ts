import { beforeEach, describe, expect, it, vi } from "vitest";
import { CopyObjectCommand } from "@aws-sdk/client-s3";
import { createObjectKey } from "../utils/storage.utils.js";
import { completeMediaUpload, createSignedUpload } from "./storage.service.js";

const mocks = vi.hoisted(() => ({
  create: vi.fn(), findOne: vi.fn(), updateOne: vi.fn(), send: vi.fn(),
}));

vi.mock("../models/MediaUpload.js", () => ({ MediaUpload: mocks }));
vi.mock("../config/r2.config.js", async () => {
  const { S3Client } = await import("@aws-sdk/client-s3");
  const config = {
    R2_BUCKET_NAME: "test-bucket",
    R2_PUBLIC_BASE_URL: "https://media.example.test",
  };
  // Synthetic credentials: signing runs locally; cloud and MongoDB calls are mocked.
  const client = new S3Client({
    region: "auto",
    endpoint: "https://00000000000000000000000000000000.r2.cloudflarestorage.com",
    credentials: { accessKeyId: "test-key", secretAccessKey: "test-secret" },
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
  });
  client.send = mocks.send;
  return { getR2Config: () => config, getR2Client: () => client };
});

const uploadId = "00000000-0000-4000-8000-000000000001";
const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jR1sAAAAASUVORK5CYII=", "base64");
function pendingUpload() {
  return {
    uploadId, authorUid: "owner", objectKey: createObjectKey("owner", "image/png"),
    mimeType: "image/png", size: png.length, status: "pending",
    expiresAt: new Date(Date.now() + 300_000),
  };
}

beforeEach(() => vi.resetAllMocks());

describe("Storage service boundaries", () => {
  it("signs only a pending key for 300 seconds with MIME and length headers", async () => {
    const result = await createSignedUpload("owner", { mimeType: "image/png", size: 3 });
    const url = new URL(result.uploadUrl);
    expect(url.hostname).toBe("test-bucket.00000000000000000000000000000000.r2.cloudflarestorage.com");
    expect(url.pathname).toMatch(/^\/pending\/evidence\/[a-f0-9]{64}\/[a-f0-9-]+\.png$/);
    expect(url.searchParams.get("X-Amz-Expires")).toBe("300");
    expect(url.searchParams.get("X-Amz-SignedHeaders")?.split(";")).toEqual(
      expect.arrayContaining(["content-type", "content-length", "host"]),
    );
    expect(mocks.create).toHaveBeenCalledWith(expect.objectContaining({
      authorUid: "owner", size: 3, status: "pending", uploadId: result.uploadId,
    }));
    expect(result.headers).toEqual({ "Content-Type": "image/png" });
  });

  it("rejects signing without an authenticated identity", async () => {
    await expect(createSignedUpload(" ", { mimeType: "image/png", size: 3 }))
      .rejects.toMatchObject({ statusCode: 401 });
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it("does not complete another user's upload", async () => {
    mocks.findOne.mockResolvedValue(null);
    await expect(completeMediaUpload("other-user", { uploadId }))
      .rejects.toMatchObject({ statusCode: 404 });
    expect(mocks.findOne).toHaveBeenCalledWith({ uploadId, authorUid: "other-user" });
    expect(mocks.send).not.toHaveBeenCalled();
  });

  it("rejects mismatched stored metadata before copying", async () => {
    mocks.findOne.mockResolvedValue(pendingUpload());
    mocks.send.mockResolvedValue({ ContentType: "image/png", ContentLength: 9, ETag: '"etag"' });
    await expect(completeMediaUpload("owner", { uploadId }))
      .rejects.toMatchObject({ statusCode: 400 });
    expect(mocks.send).toHaveBeenCalledTimes(1);
    expect(mocks.updateOne).not.toHaveBeenCalled();
  });

  it("copies the inspected version and verifies the final object before completion", async () => {
    const upload = pendingUpload();
    const head = { ContentType: "image/png", ContentLength: png.length, ETag: '"etag"' };
    mocks.findOne.mockResolvedValue(upload);
    mocks.send.mockResolvedValueOnce(head)
      .mockResolvedValueOnce({ Body: { transformToWebStream: () => new Response(png).body } })
      .mockResolvedValueOnce({}).mockResolvedValueOnce(head);
    const result = await completeMediaUpload("owner", { uploadId });
    expect(mocks.send.mock.calls[1]?.[0].input).toMatchObject({ IfMatch: '"etag"' });
    const copy = mocks.send.mock.calls[2]?.[0];
    expect(copy).toBeInstanceOf(CopyObjectCommand);
    expect(copy.input).toMatchObject({ Key: upload.objectKey, CopySourceIfMatch: '"etag"' });
    expect(mocks.updateOne).toHaveBeenCalledWith(
      { uploadId, authorUid: "owner", status: "pending" },
      { $set: expect.objectContaining({ status: "completed", etag: '"etag"' }) },
    );
    expect(result.mediaUrl).toBe(`https://media.example.test/${upload.objectKey}`);
  });
});
