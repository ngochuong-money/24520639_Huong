import { postListSchema } from "../schemas/post.schema";

import type { Post } from "../types/post.types";

const API_URL =
  import.meta.env.VITE_API_URL ??
  "http://localhost:5000";

export async function fetchPosts(
  signal?: AbortSignal
): Promise<Post[]> {
  const response = await fetch(
    `${API_URL}/api/v2/posts`,
    { signal }
  );

  if (!response.ok) {
    throw new Error("Unable to load posts.");
  }

  const data: unknown = await response.json();

  return postListSchema.parse(data);
}
