import { afterEach, describe, expect, it, vi } from "vitest";
import { uploadMediaDirectly } from "./mediaUpload.service";
import type { MediaSignResponse } from "../types/media.types";

function signedUpload(): MediaSignResponse {
  return {
    uploadId: "test-upload",
    uploadUrl: "https://00000000000000000000000000000000.r2.cloudflarestorage.com/test-bucket/pending/test.png",
    method: "PUT", headers: { "Content-Type": "image/png" },
    expiresAt: new Date(Date.now() + 300_000).toISOString(),
  };
}

afterEach(() => vi.unstubAllGlobals());

describe("Direct binary transport", () => {
  it("sends the File directly with cancellation and no Firebase token or cookies", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const file = new File(["png"], "test.png", { type: "image/png" });
    const controller = new AbortController();
    await uploadMediaDirectly(file, signedUpload(), controller.signal);
    expect(fetchMock).toHaveBeenCalledWith(expect.any(URL), {
      method: "PUT", headers: { "Content-Type": "image/png" }, body: file,
      credentials: "omit", redirect: "error", signal: controller.signal,
    });
  });

  it("rejects an expired URL before transmitting the image", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const input = { ...signedUpload(), expiresAt: new Date(0).toISOString() };
    await expect(uploadMediaDirectly(new File(["png"], "test.png", { type: "image/png" }), input))
      .rejects.toThrow("expired");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects a destination outside R2 before transmitting the image", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const input = { ...signedUpload(), uploadUrl: "https://untrusted.example/upload" };
    await expect(uploadMediaDirectly(new File(["png"], "test.png", { type: "image/png" }), input))
      .rejects.toThrow("Invalid storage upload URL");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
