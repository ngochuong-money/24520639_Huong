import { describe, expect, it, vi } from "vitest";

import { createPostSchema } from "../schemas/post.schema.js";

import { createPostOnce } from "../services/post.service.js";

const KEY = "550e8400-e29b-41d4-a716-446655440000";

describe("Post idempotency contract", () => {
  it("accepts a UUID clientRequestId", () => {
    expect(
      createPostSchema.safeParse({ caption: "Evidence", clientRequestId: KEY }).success
    ).toBe(true);
  });

  it("rejects a non-UUID clientRequestId", () => {
    expect(
      createPostSchema.safeParse({ caption: "Evidence", clientRequestId: "retry-1" }).success
    ).toBe(false);
  });
});

describe("createPostOnce", () => {
  const saved = { _id: "post-1" };

  it("creates a post when the key is new", async () => {
    const create = vi.fn().mockResolvedValue(saved);

    const result = await createPostOnce({
      findExisting: vi.fn().mockResolvedValue(null),
      create,
    });

    expect(result).toEqual({ post: saved, created: true });
    expect(create).toHaveBeenCalledTimes(1);
  });

  it("returns the existing post on retry without creating another", async () => {
    const create = vi.fn();

    const result = await createPostOnce({
      findExisting: vi.fn().mockResolvedValue(saved),
      create,
    });

    expect(result).toEqual({ post: saved, created: false });
    expect(create).not.toHaveBeenCalled();
  });

  it("returns the winner when a concurrent retry hits the unique index", async () => {
    const findExisting = vi
      .fn()
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(saved);

    const result = await createPostOnce({
      findExisting,
      create: vi.fn().mockRejectedValue({ code: 11000 }),
    });

    expect(result).toEqual({ post: saved, created: false });
  });

  it("rethrows unrelated database errors", async () => {
    await expect(
      createPostOnce({
        findExisting: vi.fn().mockResolvedValue(null),
        create: vi.fn().mockRejectedValue(new Error("db down")),
      })
    ).rejects.toThrow("db down");
  });
});
