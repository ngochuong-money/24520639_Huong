interface CreatePostOnceOptions<T> {
  findExisting: () => Promise<T | null>;
  create: () => Promise<T>;
}

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  );
}

/**
 * Idempotent create: a retry carrying the same clientRequestId returns
 * the post saved by the first request instead of inserting a duplicate.
 * The unique index settles concurrent retries; the loser re-reads the winner.
 */
export async function createPostOnce<T>({
  findExisting,
  create,
}: CreatePostOnceOptions<T>): Promise<{ post: T; created: boolean }> {
  const existing = await findExisting();

  if (existing) {
    return { post: existing, created: false };
  }

  try {
    return { post: await create(), created: true };
  } catch (error) {
    if (!isDuplicateKeyError(error)) {
      throw error;
    }

    const winner = await findExisting();

    if (!winner) {
      throw error;
    }

    return { post: winner, created: false };
  }
}
