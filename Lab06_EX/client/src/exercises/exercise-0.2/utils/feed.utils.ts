import type { Post } from "../types/post.types";

export function mergePosts(
  currentPosts: Post[],
  incomingPosts: Post[]
): Post[] {
  const postsById = new Map<string, Post>();

  for (const post of currentPosts) {
    postsById.set(post._id, post);
  }

  for (const post of incomingPosts) {
    if (!postsById.has(post._id)) {
      postsById.set(post._id, post);
    }
  }

  return Array.from(postsById.values()).sort(
    (first, second) =>
      Date.parse(second.createdAt) -
        Date.parse(first.createdAt) ||
      second._id.localeCompare(first._id)
  );
}
